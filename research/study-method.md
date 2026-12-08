# The study method, and the research behind it

This explains how **Study** mode (`engine/post.js`) decides what to show you, and which learning-science findings each rule rests on. The original feature handoff gave the rules without citations; the sources below were added afterwards. The ten journal references were checked against Crossref (DOIs resolve to the titles shown). The four book and report references have no DOI.

**Short version:** answer questions from memory instead of rereading, space each item's reviews further apart as you get it right, mix topics, fix mistakes right away, and spread the work over the days before the exam. These are the two techniques Dunlosky et al. (2013) rate "high utility" (practice testing and distributed practice), plus several moderate ones.

## What each rule does, and why

| Rule in Study | Principle | Evidence |
|---|---|---|
| You learn by answering MCQs and recall cards, not by rereading | **Retrieval practice** (the testing effect). Recalling an answer strengthens memory more than studying it again. | Roediger & Karpicke 2006; Karpicke & Roediger 2008; Dunlosky et al. 2013 (practice testing: high utility; rereading and highlighting: low) |
| Each item has a box 0–5. A right answer moves it up and pushes the next review out (0.6, 1, 3, 7, 15, 30 days); a wrong answer sends it back to box 0. | **Spaced repetition**, using a Leitner-style box system | Leitner 1972; Cepeda et al. 2006 (a large meta-analysis: spaced practice beats massed practice) |
| No review gap is longer than half the time left before the exam | **Optimal gap depends on the test date.** The best gap is roughly 10–20% of the time until the test. | Cepeda et al. 2008. Our cap is looser than that; the shorter early gaps (0.6–7 days) keep most reviews inside the recommended range. |
| Reviews come before new material in each session | Retrieval before new learning, so old items don't decay while new ones are added | Same as above; Pashler et al. 2007 (IES practice guide, recommendations 1 and 5) |
| After each new unit, one question from a different unit; the "fill" step lowers the odds of picking the same unit or question type twice in a row | **Interleaving.** Mixed practice teaches you to tell problem types apart, not just repeat one method. | Rohrer & Taylor 2007; Kornell & Bjork 2008 |
| A wrong MCQ shows the correct answer and explanation, then comes back about 5 items later as "Try again" | **Feedback after testing**, plus a quick second retrieval. Feedback corrects errors, and multiple-choice lures don't stick when feedback follows. | Butler & Roediger 2008; Karpicke & Roediger 2008 (re-testing items you already got right still helps) |
| Mastery weights recent answers more (each answer's weight halves every 6 days); weak units get extra questions and a "Refresher" reread | **Forgetting:** retention drops quickly without review, so recent performance is the better guide | Ebbinghaus 1885; Murre & Dros 2015 (replication of the forgetting curve) |
| Unread units are spread over the days left, and the last 1–2 days are review only | **Distributed practice** instead of cramming | Cepeda et al. 2006; Dunlosky et al. 2013 (distributed practice: high utility) |
| "Explain" on highlighted text, and "Ask why" after a question | **Self-explanation and elaborative interrogation:** explaining why something is true | Chi et al. 1994; Dunlosky et al. 2013 (both: moderate utility) |
| Each unit starts with the lecture PDF and a "your notes should capture" list | Making notes you then test yourself on, not rereading | Dunlosky et al. 2013; Pashler et al. 2007 |

## What we chose ourselves (not from a paper)

The research shows *that* spacing, testing and interleaving work. It does not pin down these exact numbers, which are reasonable defaults:

- the gaps 0.6 / 1 / 3 / 7 / 15 / 30 days
- the 6-day half-life for mastery
- 25-minute sessions
- the pick weights for question types (MCQ 1, card 0.45)
- the 30% / 80% warm-up shares

Change them in `buildSession()` and `srRecord()` if they feel off.

## What Study does not cover

- **Transfer to new problems.** Studies of interleaving and "desirable difficulties" (Bjork & Bjork 2011) show learning holds up best when you practise varied, effortful problems. Many of the site's MCQs still test recognition of the lesson's wording. Finals ask you to apply ideas to new problems, so do **past exams by hand, timed**, after the units. That is the part of the method Study can't replace.
- **Writing.** Study's questions are multiple choice or short recall prompts. Written and coding answers (most of ECE 252's final) need practice on paper.
- **Accuracy of generated content.** The questions were generated and spot-checked, not all verified by hand. If something looks off, check the slides.

## References

- Bjork, E. L., & Bjork, R. A. (2011). Making things hard on yourself, but in a good way: Creating desirable difficulties to enhance learning. In M. A. Gernsbacher, R. W. Pew, L. M. Hough, & J. R. Pomerantz (Eds.), *Psychology and the real world* (pp. 56–64). Worth.
- Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. *Memory & Cognition, 36*(3), 604–616. https://doi.org/10.3758/MC.36.3.604
- Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin, 132*(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354
- Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science, 19*(11), 1095–1102. https://doi.org/10.1111/j.1467-9280.2008.02209.x
- Chi, M. T. H., de Leeuw, N., Chiu, M.-H., & LaVancher, C. (1994). Eliciting self-explanations improves understanding. *Cognitive Science, 18*(3), 439–477. https://doi.org/10.1207/s15516709cog1803_3
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology. *Psychological Science in the Public Interest, 14*(1), 4–58. https://doi.org/10.1177/1529100612453266
- Ebbinghaus, H. (1885/1913). *Memory: A contribution to experimental psychology* (H. A. Ruger & C. E. Bussenius, Trans.). Teachers College, Columbia University.
- Karpicke, J. D., & Roediger, H. L. (2008). The critical importance of retrieval for learning. *Science, 319*(5865), 966–968. https://doi.org/10.1126/science.1152408
- Kornell, N., & Bjork, R. A. (2008). Learning concepts and categories: Is spacing the "enemy of induction"? *Psychological Science, 19*(6), 585–592. https://doi.org/10.1111/j.1467-9280.2008.02127.x
- Leitner, S. (1972). *So lernt man lernen*. Herder.
- Murre, J. M. J., & Dros, J. (2015). Replication and analysis of Ebbinghaus' forgetting curve. *PLOS ONE, 10*(7), e0120644. https://doi.org/10.1371/journal.pone.0120644
- Pashler, H., Bain, P. M., Bottge, B. A., Graesser, A., Koedinger, K., McDaniel, M., & Metcalfe, J. (2007). *Organizing instruction and study to improve student learning* (NCER 2007-2004). Institute of Education Sciences, U.S. Department of Education.
- Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science, 17*(3), 249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. *Instructional Science, 35*(6), 481–498. https://doi.org/10.1007/s11251-007-9015-8
