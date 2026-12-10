"""Spoken payslip generation in Sinhala and Tamil using Gemini models.

Flow:
1. FAST_MODEL drafts a natural spoken explanation in Sinhala or Tamil using strictly computed numbers.
2. Verification checks that every amount appears and no other number does; if not, falls back to a deterministic template.
3. TTS_MODEL converts the text to spoken audio.
4. Audio is converted to standard 24kHz 16-bit mono WAV and cached in backend/.cache/.
"""

import hashlib
import io
import re
from pathlib import Path
import wave
from google.genai import types

from app.ai.client import get_client
from app.ai.models import FAST_MODEL, TTS_MODEL
from app.core.wages import Payslip

CACHE_DIR = Path(__file__).resolve().parents[2] / ".cache"


def ensure_wav(
    audio_bytes: bytes,
    sample_rate: int = 24000,
    channels: int = 1,
    sample_width: int = 2,
) -> bytes:
    """Ensure audio bytes have a standard RIFF/WAV header (24kHz 16-bit mono PCM)."""
    if audio_bytes.startswith(b"RIFF"):
        return audio_bytes

    out = io.BytesIO()
    with wave.open(out, "wb") as wav_file:
        wav_file.setnchannels(channels)
        wav_file.setsampwidth(sample_width)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(audio_bytes)

    return out.getvalue()


_NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def _norm_number(raw: str) -> str:
    """Normalise a number string: drop thousands commas and trailing decimal zeros."""
    n = raw.replace(",", "")
    return n.rstrip("0").rstrip(".") if "." in n else n


def _amount_forms(cents: int) -> set[str]:
    """Normalised ways an amount may be spoken: whole rupees, or rupees with cents."""
    return {_norm_number(f"{cents // 100}"), _norm_number(f"{cents // 100}.{cents % 100:02d}")}


def verify_explanation_amounts(text: str, payslip: Payslip) -> bool:
    """Verify the generated explanation against the computed payslip.

    Every required amount must appear as a whole number in the text, and the text
    may contain no number that is not one of the payslip's own figures. So an
    omitted, altered or invented number returns False.
    """
    found = {_norm_number(m) for m in _NUM.findall(text)}

    required_cents = [payslip.basic_pay, payslip.gross, payslip.epf_employee, payslip.net]
    if payslip.advance_deducted > 0:
        required_cents.append(payslip.advance_deducted)
    if payslip.over_kilo_pay > 0:
        required_cents.append(payslip.over_kilo_pay)
    if payslip.allowances > 0:
        required_cents.append(payslip.allowances)

    for amt in required_cents:
        if amt and not (_amount_forms(amt) & found):
            return False

    allowed: set[str] = set()
    for cents in (
        payslip.basic_pay, payslip.over_kilo_pay, payslip.allowances, payslip.gross,
        payslip.epf_employee, payslip.advances, payslip.advance_deducted,
        payslip.advance_carried_forward, payslip.net,
    ):
        allowed |= _amount_forms(cents)
    for value in (payslip.days_present, payslip.below_norm_days, 8, 12, 3):
        allowed.add(str(value))
    for kg in (payslip.total_kg, payslip.over_kg):
        allowed |= {_norm_number(f"{kg:.1f}"), _norm_number(f"{kg:.2f}")}
    if payslip.worker_no:
        allowed |= {_norm_number(m) for m in _NUM.findall(payslip.worker_no)}

    return found <= allowed


def get_deterministic_explanation(payslip: Payslip, lang: str) -> str:
    """Deterministic fallback templates guaranteeing 100% amount accuracy."""
    name = payslip.worker_name or (
        f"Worker {payslip.worker_no}" if payslip.worker_no else "Worker"
    )
    basic = f"{payslip.basic_pay // 100:,}"
    over = f"{payslip.over_kilo_pay // 100:,}"
    allowance = f"{payslip.allowances // 100:,}"
    gross = f"{payslip.gross // 100:,}"
    epf = f"{payslip.epf_employee // 100:,}"
    advances = f"{payslip.advance_deducted // 100:,}"
    net = f"{payslip.net // 100:,}"

    if lang == "si":
        parts = [
            f"ආයුබෝවන් {name}. මේ මාසයේ ඔබ දින {payslip.days_present}ක් සේවය කර තේ දළු කිලෝ {payslip.total_kg:.1f}ක් නෙළා ඇත.",
            f"ඔබගේ මූලික වැටුප රුපියල් {basic}කි.",
        ]
        if payslip.over_kilo_pay > 0:
            parts.append(f"අමතර දළු දීමනාව රුපියල් {over}කි.")
        if payslip.allowances > 0:
            parts.append(f"පැමිණීමේ දීමනාව රුපියල් {allowance}කි.")
        parts.append(f"මුළු දළ ආදායම රුපියල් {gross}කි.")
        parts.append(f"සේවක EPF අරමුදල සඳහා රුපියල් {epf}ක් අඩු කර ඇත.")
        if payslip.advance_deducted > 0:
            parts.append(f"ලබාගත් අත්තිකාරම් මුදල් රුපියල් {advances}ක් අඩු කර ඇත.")
        parts.append(f"ඒ අනුව ඔබගේ ශුද්ධ වැටුප රුපියල් {net}කි. ඔබට ස්තූතියි!")
        return " ".join(parts)

    # Default to Tamil ('ta')
    parts = [
        f"வணக்கம் {name}. இந்த மாதம் நீங்கள் {payslip.days_present} நாட்கள் வேலை செய்து {payslip.total_kg:.1f} கிலோ கொழுந்து பறித்துள்ளீர்கள்.",
        f"உங்கள் அடிப்படை சம்பளம் ரூபா {basic}.",
    ]
    if payslip.over_kilo_pay > 0:
        parts.append(f"மேலதிக கொழுந்து கொடுப்பனவு ரூபா {over}.")
    if payslip.allowances > 0:
        parts.append(f"வருகை கொடுப்பனவு ரூபா {allowance}.")
    parts.append(f"மொத்த சம்பளம் ரூபா {gross}.")
    parts.append(f"ஊழியர் EPF பிடித்தம் ரூபா {epf}.")
    if payslip.advance_deducted > 0:
        parts.append(f"முற்பணம் பிடித்தம் ரூபா {advances}.")
    parts.append(f"உங்கள் நிகர சம்பளம் ரூபா {net}. நன்றி!")
    return " ".join(parts)


def generate_payslip_explanation(payslip: Payslip, lang: str = "ta", client=None) -> str:
    """Generate a spoken explanation using FAST_MODEL, verified against computed amounts."""
    if lang not in {"ta", "si"}:
        lang = "ta"

    lang_name = "Sinhala" if lang == "si" else "Tamil"

    prompt = f"""You are a polite, warm estate payroll assistant speaking to a Sri Lankan tea or cinnamon estate worker.
Language requested: {lang_name} ({lang}).

Worker details and strictly computed financial figures:
- Worker Name: {payslip.worker_name or 'Worker'} (Badge: {payslip.worker_no or 'N/A'})
- Days Present: {payslip.days_present}
- Total Plucked Green Leaf: {payslip.total_kg:.1f} kg
- Basic Wage: Rs {payslip.basic_pay // 100:,}
- Over-kilo Plucking Incentive: Rs {payslip.over_kilo_pay // 100:,}
- Attendance Allowance: Rs {payslip.allowances // 100:,}
- Gross Earnings: Rs {payslip.gross // 100:,}
- Statutory Employee EPF Deduction (8%): Rs {payslip.epf_employee // 100:,}
- Cash Advances Deducted: Rs {payslip.advance_deducted // 100:,}
- Net Payable Wage: Rs {payslip.net // 100:,}

CRITICAL INSTRUCTIONS:
1. Write a short, warm, spoken explanation of this payslip in natural spoken {lang_name}.
2. NEVER calculate or modify ANY numbers. Only use the EXACT rupee amounts provided above.
3. You MUST include every single provided amount in your explanation ({payslip.basic_pay // 100:,}, {payslip.gross // 100:,}, {payslip.epf_employee // 100:,}, {payslip.advance_deducted // 100:,}, {payslip.net // 100:,}) clearly so the worker understands each line item.
4. Output ONLY the plain speech text without Markdown, bullets, or English annotations.
"""

    try:
        if client is None:
            client = get_client()

        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=prompt,
        )

        text = response.text.strip() if response.text else ""
        if text and verify_explanation_amounts(text, payslip):
            return text
    except Exception:
        # Fall back gracefully to deterministic template
        pass

    return get_deterministic_explanation(payslip, lang)


def generate_tts_wav(text: str, client=None) -> bytes:
    """Generate speech audio using TTS_MODEL and format as standard 24kHz WAV."""
    if not text:
        raise ValueError("Text for TTS cannot be empty")

    if client is None:
        client = get_client()

    config = types.GenerateContentConfig(
        response_modalities=["AUDIO"],
    )

    response = client.models.generate_content(
        model=TTS_MODEL,
        contents=text,
        config=config,
    )

    audio_bytes = None
    if response.candidates:
        for candidate in response.candidates:
            if candidate.content and candidate.content.parts:
                for part in candidate.content.parts:
                    if part.inline_data and part.inline_data.data:
                        audio_bytes = part.inline_data.data
                        break

    if not audio_bytes:
        raise ValueError("No audio content received from TTS model")

    return ensure_wav(audio_bytes, sample_rate=24000)


def payslip_digest(payslip: Payslip) -> str:
    """Short hash of every payslip amount, so changed pay never reuses old audio."""
    return hashlib.sha256(payslip.model_dump_json().encode("utf-8")).hexdigest()[:12]


def get_cached_audio_path(worker_no: str, lang: str, digest: str | None = None) -> Path:
    """Return local disk cache path for worker audio (keyed by the payslip's contents)."""
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    suffix = f"_{digest}" if digest else ""
    return CACHE_DIR / f"payslip_{worker_no}_{lang}{suffix}.wav"


def get_or_generate_spoken_payslip(
    payslip: Payslip,
    lang: str = "ta",
    client=None,
    use_cache: bool = True,
) -> bytes:
    """Retrieve cached audio or generate spoken payslip WAV audio."""
    worker_no = payslip.worker_no or "unknown"
    cache_path = get_cached_audio_path(worker_no, lang, payslip_digest(payslip))

    if use_cache and cache_path.is_file():
        return cache_path.read_bytes()

    text = generate_payslip_explanation(payslip, lang=lang, client=client)
    wav_bytes = generate_tts_wav(text, client=client)

    try:
        cache_path.write_bytes(wav_bytes)
    except Exception:
        pass  # Non-fatal if caching fails

    return wav_bytes
