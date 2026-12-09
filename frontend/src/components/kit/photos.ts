/**
 * Estate photography, all from Unsplash under the Unsplash License.
 * Photographers are credited in public/photos/CREDITS.md.
 * The photos are decorative, so screens render them with an empty alt.
 */
export const PHOTOS = {
  estateHero: '/photos/estate-hero.webp',
  estatePath: '/photos/estate-path.webp',
  estateAerial: '/photos/estate-aerial.webp',
  pluckersAerial: '/photos/pluckers-aerial.webp',
  pluckerElder: '/photos/plucker-elder.webp',
  pluckerWoman: '/photos/plucker-woman.webp',
  pluckersGroup: '/photos/pluckers-group.webp',
  pluckersField: '/photos/pluckers-field.webp',
  teaBuds: '/photos/tea-buds.webp',
  teaLeaves: '/photos/tea-leaves.webp',
  cinnamonBundle: '/photos/cinnamon-bundle.webp',
  cinnamonSticks: '/photos/cinnamon-sticks.webp',
  factoryFloor: '/photos/factory-floor.webp',
  factoryMachine: '/photos/factory-machine.webp',
} as const

export type PhotoName = keyof typeof PHOTOS
