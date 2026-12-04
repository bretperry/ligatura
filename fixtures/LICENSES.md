# Fixture licenses

The code in this repository is MIT. **The fixture data is not.** Each fixture's text keeps the
license of its source, listed below. Check a row before redistributing a fixture's JSONL files.
Each fixture's `README.md` has the full provenance.

| Fixture | Text | License of the source |
|---|---|---|
| `augustine-vulgate`, `augustine-drc` | Du Bois/Pusey *Confessions* (Gutenberg #33849); Clementine Vulgate and Douay-Rheims (jam963/parallel-catholic-bible-versions) | Public domain; CC0 |
| `kempis-gospels` | Benham's *Imitation* (Gutenberg #1653); KJV (open-bibles) | Public domain |
| `nt-ot-fr`, `-de`, `-es`, `-it`, `-ar` and `-en` variants | Ostervald, Luther 1912, Reina-Valera 1909, Riveduta 1927, Van Dyck; KJV | Public domain, as distributed by open-bibles and eBible.org |
| `lxx-nt` | SBLGNT; Swete's LXX (First1KGreek); Swete's *Introduction* tables | CC BY 4.0; CC BY-SA 4.0; public domain |
| `hbo-parallels` | Westminster Leningrad Codex via OSHB | Text public domain; encoding CC BY 4.0 |
| `sahidic-nt-ot` | Sahidic OT (CoptOT via Coptic Scriptorium) | CC BY-SA 4.0. The Sahidica NT is "for academic use only" and is not in the repository |
| `itihasa-sa-en` | Itihāsa corpus; Dutt's translations | Apache-2.0; public domain |
| `shankara-upanisads` | GRETIL TEI files | **CC BY-NC-SA 4.0** (non-commercial, share-alike). The *Bhagavadgītā* file says "for reference purposes only" |
| `ghazali-quran` | Tanzil Uthmani text; OpenITI Ghazālī | **Tanzil: CC BY 3.0, text "may not be changed"**, source link required. OpenITI: CC BY 4.0; the Shamela text's own terms are unstated |
| `saao-akk-en` | SAAo/SAA10 transliteration and translations (ORACC) | Project metadata says CC0. **The translations have no separate license statement** |
| `waste-land` | Gutenberg texts (public domain in the US); Perseus TEI; SuttaCentral | Public domain; CC BY-SA, unverified; CC0, not re-checked |

Fixtures that link a file from another fixture (`nt-ot-*-en`) use a symlink. On Windows, enable
`git config core.symlinks true` (and Developer Mode) before cloning.
