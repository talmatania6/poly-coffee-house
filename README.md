# Poly Coffee House · Taking an Order Without Guessing

An interactive, roughly 10-minute microlearning module for new counter staff at the **Poly** coffee-shop chain. Learners practise collecting every detail of an order, asking clarifying questions instead of guessing, checking for allergies and passing them on to the prep team, and reading the order back before it goes to the bar. The module is delivered to Moodle as a **SCORM 1.2** package and reports the learner's name, score, status and individual answers.

The learner-facing interface is in Hebrew (right-to-left).

| | |
| --- | --- |
| **Team** | Tal Matania, Mika Hadany · Group 3 |
| **Course** | Programming 3 · Dr. Dan Cohen-Vaks and Aluma Apel · Third year, Learning Technologies, HIT (Holon Institute of Technology) |
| **Client** | Poly coffee-shop chain · Contact: Roni Shapira, team manager |
| **Live demo (no LMS)** | https://talmatania6.github.io/poly-coffee-house/ |

---

## Running the module

### 1. Outside an LMS (GitHub Pages or locally)
- **Online:** open the live demo link above.
- **Locally:** serve the folder with any static server (for example `python -m http.server`) and open `index.html`. Opening the file directly in a browser also works.
- Outside an LMS the module runs in full as a practice session: no notice is shown, nothing is saved, and learners type their own name.

### 2. In Moodle (SCORM 1.2)
1. Zip `imsmanifest.xml`, `index.html`, `README.md` and the `css/`, `js/` and `audio/` folders. `imsmanifest.xml` must sit at the **root** of the ZIP, with no wrapping folder.
2. In Moodle: *Add an activity* → **SCORM package** → upload the ZIP.
3. Test with a regular attempt. Moodle does not store any data in *Preview* mode.

---

## Project structure

```
imsmanifest.xml              SCORM 1.2 manifest (every file below is listed in it)
index.html                   the whole module, one page
README.md
SCORM_SPEC.md                LMS connection spec: decisions, field mapping, edge cases (repository only)
css/
  bootstrap-grid.rtl.min.css       Bootstrap 5.3.3, RTL grid
  bootstrap-utilities.rtl.min.css  Bootstrap 5.3.3, RTL utility classes
  style.css                        the module's own styles (sections listed at the top)
js/
  SCORM_API_wrapper.js       pipwerks SCORM wrapper (unmodified)
  scorm.js                   LMS connection: name, interactions, score, status, exit
  data.js                    all learner-facing text (Hebrew) and question data
  app.js                     module logic: chapters, activities, the final shift
audio/
  rb-1.wav … rb-7.wav        the recorded read-back conversation (chapter 05)
  rb-mine.wav                the learner's own read-back, played after the ordering task
```

---

## Learning flow

| Chapter | Content | Interaction |
| --- | --- | --- |
| Opening | A roller shutter lifts, a receipt prints, a "without guessing" stamp lands | Flip the hanging "Closed / Open" sign (drag, tap, or keyboard) |
| 01 · What's in an order | The eight details every order needs | Scroll (swipe on phones) to fill in a receipt; an "Ask or assume?" card deck |
| 02 · Dana at the counter | Clarifying questions in a live conversation | Choose a reply; the receipt fills in as you go |
| 03 · Making Omer's order | Preparing a drink, and asking when a detail is missing | Drag-and-drop prep station |
| 04 · Allergies | Ask, label, and tell the team | Choose a response; place an allergy label by drag and drop |
| 05 · Read-back | Repeating the order before it is sent | Recorded conversation with pause and resume; drag the read-back into the right order |
| 06 · The shift | **Assessment**: four decisions with one customer | Single choice, multiple choice, spot the wrong lines on a ticket, optional hint |
| Finish | Completion card with score, breakdown and save status | "Start again" |

**Assessment inputs:** the learner's name (text field with validation) and closed-answer selections.

**Learner feedback:** a prompt when no answer is selected, a message when the name is empty or invalid, and specific feedback for correct, partially correct and incorrect answers.

---

## LMS integration (SCORM 1.2)

The full design decisions are documented in [`SCORM_SPEC.md`](https://github.com/talmatania6/poly-coffee-house/blob/main/SCORM_SPEC.md). In short:

- **Learner name:** read from `cmi.core.student_name`. Moodle returns "Last, First"; the module shows it as "First Last" in a locked field. Outside an LMS the field is editable.
- **Interactions:** sent when the learner presses "Submit" at the end of the shift, one set per attempt.

| id | type | correct | weight |
| --- | --- | --- | --- |
| `Q1_clarify_request` | choice | `b` | 25 |
| `Q2_incomplete_order_case` | choice | `b` | 20 (15 with hint) |
| `Q2_hint_used` | true-false | `t`/`f` | 0 (information only) |
| `Q3_allergy_critical` | choice | `b` | 25 |
| `Q4_ticket_check` | choice | `b,d,h` | 30 |

- **Score:** the sum of points, 0–100, sent in `cmi.core.score.raw`.
- **Status:** `passed` only with a score of 75 or more **and** a correct answer on the allergy question; otherwise `failed`. A `passed` status is never downgraded within the same attempt.
- **Allergy objective:** the `ALLERGY_CORE_RULE` objective is reported as `passed` or `failed`, so it shows up in Moodle's objectives report.
- **Leaving mid-module:** session time is saved and the status stays `incomplete`.
- **Review / browse mode:** nothing is sent, and the learner sees a notice.

---

## Accessibility (WCAG 2.1 AA)

- Automated scan with axe-core: 0 issues.
- Every drag interaction has a keyboard alternative: press Enter on an item, then Enter on its target.
- The opening sign flips with a tap, Enter, Space or the arrow keys, not only by dragging (WCAG 2.5.1).
- While the opening shutter is down, the page behind it is `inert`, so keyboard and screen-reader focus never lands on hidden content.
- A **"Pause animations"** button in the top corner. The choice is remembered on the device, and the module also respects the system's *reduce motion* setting.
- Text contrast of at least 4.5:1 and touch targets of at least 44×44 px.
- Landmarks: `header`, `nav` with `aria-label`, `main`, `footer`. Conversations use `aria-live`, and the recordings have on-screen captions.

---

## Technology

HTML, CSS and vanilla JavaScript, with **Bootstrap 5.3.3** (RTL build, grid and utility classes only; no Reboot and no Bootstrap JavaScript). All illustrations and characters are drawn in SVG and CSS. No build step and no runtime dependencies beyond the files in this repository.

---

## Credits and licenses

| Component | Source | License |
| --- | --- | --- |
| Bootstrap 5.3.3 | https://getbootstrap.com | MIT |
| SCORM API Wrapper | pipwerks, Philip Hutchison | MIT |
| Fonts: Phudu, Karantina, Inter, Heebo, Courier Prime | Google Fonts | SIL Open Font License |
| Voice recordings (`audio/`) | Generated with Google AI Studio (Gemini text-to-speech) | AI-generated, disclosed in the product |
| Illustrations, characters, copy | Created for this project, with AI assistance | — |

**Use of AI:** the code and content were developed with Claude Code (Anthropic). The voices were generated in Google AI Studio, and a free AI chat was used to draft prompts. Full details are in the AI-use appendix of the companion booklet. The customers and orders in the module are examples only; they are not an official procedure or menu of the chain.

---

## Known issues and limitations

- `style.css` still contains 87 selectors that are defined more than once. These are order-dependent overrides (for example, the mobile layout of the opening screen); merging them would change the design, so they are documented at the top of the file.
- No mid-module bookmarking (`suspend_data`): returning to the module starts from the beginning.
- Fonts load from Google Fonts, so without an internet connection the module falls back to system fonts.
