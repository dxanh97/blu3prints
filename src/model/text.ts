export const titleCase = (word: string) => word[0].toUpperCase() + word.slice(1);

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;
