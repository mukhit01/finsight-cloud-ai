interface Titled {
  title: string;
  titleKey?: string;
}

/**
 * The title to save from a form. A sample record keeps its translated title
 * until someone types a different one.
 */
export const titleFields = (
  record: Titled | undefined,
  titleOf: (record: Titled) => string,
  typed: string,
): Titled => {
  const title = typed.trim();
  return record?.titleKey && titleOf(record) === title
    ? { title: record.title, titleKey: record.titleKey }
    : { title, titleKey: undefined };
};
