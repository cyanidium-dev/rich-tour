export function formatDate(isoDate: string): string {
  const year = isoDate?.slice(2, 4);
  const month = isoDate?.slice(5, 7);
  const day = isoDate?.slice(8, 10);

  return `${day}.${month}.${year}`;
}
