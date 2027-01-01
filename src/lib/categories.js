// Category slugs are ASCII; these are the labels people read.
const LABELS = { tecnologia: 'Tecnología' };

export const categoryLabel = (slug) => LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);
