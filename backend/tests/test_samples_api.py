from fastapi.testclient import TestClient

from app.main import app


def test_saved_reading_is_labelled_and_has_rows() -> None:
    res = TestClient(app).get("/api/samples/tea_page2/saved")
    assert res.status_code == 200
    data = res.json()
    assert data["saved"] is True and data["crop"] == "tea"
    assert len(data["rows"]) == 8
    assert "_eval" not in data


def test_unknown_sample_is_404() -> None:
    assert TestClient(app).get("/api/samples/../../etc/saved").status_code == 404
    assert TestClient(app).get("/api/samples/nope/saved").status_code == 404
