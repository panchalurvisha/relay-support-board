export const STATUSES = ['Open', 'In-Progress', 'Resolved'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const TITLE_LIMIT = 120;
export const DESCRIPTION_LIMIT = 2000;

export function ticketTextErrors({ title, description }) {
  const errors = {};
  if (typeof title !== 'string' || !title.trim()) errors.title = 'Enter a title.';
  else if (title.trim().length > TITLE_LIMIT) errors.title = `Use at most ${TITLE_LIMIT} characters.`;
  else if (title.includes('\u0000')) errors.title = 'Remove null characters.';
  if (typeof description !== 'string' || !description.trim()) errors.description = 'Enter a description.';
  else if (description.trim().length > DESCRIPTION_LIMIT) errors.description = `Use at most ${DESCRIPTION_LIMIT} characters.`;
  else if (description.includes('\u0000')) errors.description = 'Remove null characters.';
  return errors;
}
