---
name: interactive-case-study
description: Write implementation prompts or build interactive portfolio case studies from websites, slide decks and design handoffs such as FigCraft. Use for faithful embedded product flows, especially when a template or screenshot gallery already exists. Skip ordinary galleries and unrelated app development.
---

# Interactive case studies

## Respect the deliverable

Identify whether the user wants a prompt, audit or working code. In prompt mode inspect sources and write a self-contained brief for the next agent. Leave site code and assets unchanged. When replacing a brief remove obsolete instructions and check for contradictions. In build mode implement and test authorized changes.

## Establish evidence

1. Inspect the route, components, event handlers, assets, responsive behavior and reference project. Include local untracked work. Trace what a tap actually does and identify the gap.
2. Separate template from product. Reuse editorial rhythm, navigation, typography and responsive system. Source product identity, geometry, gestures and state changes from the handoff. Avoid unrelated reference interactions.
3. Map each source fact, decision, alternative, metric qualifier and visual to a section or state. Resolve duplicates and distinguish estimates, examples and outcomes. Preserve scope when reordering. Never invent research, ownership or causality.
4. For ZIP-based FigCraft inspect document.json, page IDs, node hierarchy, mirror sources, instance overrides, library components, vectors, fonts, image hashes, annotations and prototype links. Respect exclusions. Locate candidates with text search and verify visually. Hidden layers and adjacent revisions can mislead. Record page and frame IDs with confidence. Never infer flow order from IDs.

## Design small real tasks

Choose representative flows that show the decision. For short demos aim for two to four screens per task with secondary interactions inside those views. Honor requested interaction counts. Count distinct changes to product state. Exclude repeated targets, hover, replay, navigation, animation and input variants.

Write a transition table with source frame, initial state, control, trigger, guard, feedback, changed data, destination, cancel and reset. Give each behavior an observable pass condition. Separate roles when people or data differ. Use one coherent revision per path. Distinguish direct submission from selection followed by confirmation.

For example, a recognition demo can let a reader choose a peer, change the choice and commit once. An independent recipient demo can reveal a card, browse the deck and preview sharing. Check that the chosen identity carries through submission, a cancelled swipe leaves the counter unchanged and dismissing a preview restores the same card. Adapt to other products.

## Specify or implement fidelity

- Place controls inline beside the decision. Give a short invitation. Keep the story understandable without completing a demo.
- Remove obsolete zoom links, gallery listeners, slideshow steps, hints and styles when direct manipulation is requested. Avoid full-screen click targets and screenshot hotspots.
- Extract original art and component variants offline. Render changing text, controls, inputs and moving layers independently. Preserve aspect ratio, clipping, typography, alignment and color. Keep archives out of runtime downloads. Report missing layers precisely.
- Model local state per demo. Guard duplicate actions, support cancellation and replay, preserve focus and clean up listeners. Keep simulated sends, sharing, permissions and transactions local.
- Use source motion where available. Label inferred timings as defaults. Provide immediate feedback, reduced motion, keyboard alternatives, accessible names, touch targets and native vertical scrolling.

## Verify

In prompt mode include project paths, evidence map, removals, flow contracts, fidelity rules, acceptance tests and delivery evidence. Audit each requirement against a concrete behavior. Distinguish candidate frames from verified matches. Never claim unperformed tests.

In build mode test real input including invalid actions, repeated taps, interrupted gestures, reset, responsive changes and independent cold starts. Compare each state to the design at matching scale. Check network requests, console, navigation and adjacent projects. Report tested actions, provenance, gaps and preview instructions.

## NextLevel Kudos calibration

Use these requirements when maintaining the NextLevel case study.

- Preserve the ELSA portfolio shell. Keep News out of the main-tag scope. Use the supplied transparent NextLevel logo and the Kudos and LinkedIn illustrations from `img/nextlevel/Portfolio 2026.figcraft`. Extract the artwork as standalone layers and let it blend into the page. Keep the hero artwork within the viewport in desktop, phone, and short landscape layouts. Verify that horizontal scrolling is absent and vertical scrolling works. Omit the hero’s K-factor link and retain the metric in Results.
- Use the ELSA-style top-right icon for Replay and reveal it after the first deliberate product interaction. Remove outside Next controls. Keep surrounding helper text quiet, centered to the frame, and present only where it helps.
- In Send, keep Skip’s font size, weight, line height, and alignment consistent across source variants. Give peers readable hover and selection colors. Selecting a person starts a 2.5-second countdown and fills the in-app Next button. Next commits immediately if pressed early. Expiry automatically commits the selected person and advances. Changing peers restarts the countdown. Replay cancels it.
- In Receive, rest on the upright, untinted recognition card with the source footer and correct LinkedIn logo. Hide reset controls until deliberate interaction. During right drag, move and tilt the entire card clockwise, build the translucent blue tint across it, and keep the white share arrow centered. A committed right swipe opens the current card’s local LinkedIn preview. During left drag, tilt the current card out of the way to expose the next distinct handoff card below it. A committed left swipe promotes that same card and advances the counter once. A short or canceled swipe returns to the current card. Keep the deck finite and preserve each card’s authored sticker and recognition copy.
- Show the Receive swipe hint only after three seconds of inactivity while its section is visible. Restart the idle clock on pointer, touch, keyboard, and scroll activity. Clear the hint when interaction starts or the section leaves view. Adapt ELSA’s hand shape and easing, with a small fingertip movement, wrist tilt around the contact point, and a subtle contact cue. Preserve the timing under visibility changes and provide the keyboard gesture with reduced motion.
- Use the actual in-app profile menu and theme picker. Update the top-left status toggle to match the theme. Keep meaningful historical comparisons and drop redundant color-only profile examples. Feather the onboarding background glow so it does not appear as a box.
- When the personalisation phone comes into view, demonstrate the three-dot menu and Change theme, then wait with the bottom sheet open. Play the existing ELSA tap JSON over the bottom sheet header, clear of the theme swatches. Leave the theme choice to the reader, respect reduced motion and stop the guide if the reader has already interacted.
- Keep the profile badge artwork and labels within their cells without clipping. Let readers scroll the profile body to see the next row while keeping the app navigation visible. Where an alternate receiving card is already accessible in the deck, omit an extra section that only describes that variation.
- Build the hero montage from the original Kudos handoff screens, using the portfolio slide for the stagger and framing. Render each decorative screen as a single high-resolution surface so its text moves with it. Let the outer lanes drift up-right and the middle lane drift down-left. Loop the lanes beyond the fixed, feathered outline from the annotated reference. Ease the lanes to a stop on hover and ease back into motion when the pointer leaves. Pause the motion offscreen and respect reduced motion.
- Keep the hero’s scroll cue above the fixed bottom blur. Check the full stacking order so a glow or other isolated ancestor cannot trap the cue below the blur.
- Hang the opening quotation mark outside the Giving Kudos heading so the words align with the section copy. Match the Actively looking switch and checkmark to the header in both profile examples and the interactive picker.
