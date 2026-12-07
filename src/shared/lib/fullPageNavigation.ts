export function loadPage(path: string) {
  // A full reload after sign-out drops the router cache and client state of the cabinet.
  window.location.href = path;
}
