// CI refreshes the profile text independently of the desktop media watcher.
// Keep both images on the same published revision until the next track.
export function banner(readme,alt) {
  const revision=readme.match(/raw\.githubusercontent\.com\/shidot3m\/shidot3m\/([a-f0-9]{40})\/profile\/cover\.svg/)?.[1]??'widget';
  const base='https://raw.githubusercontent.com/shidot3m/shidot3m/'+revision+'/profile/';
  return `<picture>
  <source media="(max-width: 700px)" srcset="${base}mobile.svg">
  <img src="${base}cover.svg" width="100%" alt="${alt}">
</picture>`;
}
