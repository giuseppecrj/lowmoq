import { fieldNotes, validateFieldNotes } from "../src/data/field-notes";

const errors = validateFieldNotes();
if (errors.length) {
  for (const error of errors) console.error(error);
  process.exit(1);
}
console.log(`validate: ${fieldNotes.length} blog posts ok`);
