# US College Admissions AI Counselor — English version (skill · prompt)

Step-by-step setup: https://www.uscollegeroadmap.com/en/guide/ai (choose **English** under "File language").

A free instruction set plus reference files that make ChatGPT, Gemini or Claude counsel you like a US college admissions counselor.
The reference files come from data that [US College Roadmap](https://www.uscollegeroadmap.com/en) has verified against official pages. 한국어판은 [위 폴더](../README.md)에 있어요.

## What it does

- Listens to your grade, major, grades and activities, then sets the one to three things to do first.
- Covers building your story, activities (ECs) and impact, recommendations, essays, application plans (ED/EA/RD) and financial aid.
- States facts such as deadlines, admit rates and amounts only from official sources, and says "needs checking" when it doesn't know.

## What it won't do

- **It doesn't predict your chances.** No probabilities or safety/reach verdicts — only facts (score ranges, admit rates).
- **It doesn't write essays, activity descriptions or recommendations for you.** It draws your story out with questions and reacts to what you wrote. The Common App treats submitting AI-generated content as your own as fraud ([Fraud Policy](https://www.commonapp.org/fraud-policy)).
- It doesn't guarantee admission.

## Files

| File | What it is |
|---|---|
| [PROMPT.md](PROMPT.md) | The full counselor instructions (12 chapters). Paste into any AI. |
| [QUICK-START.md](QUICK-START.md) | 12 questions you can use right away |
| [knowledge-all.md](knowledge-all.md) | The 8 reference files merged into one |
| [us-college-consultant-en/](us-college-consultant-en/) | Skill folder: `SKILL.md` (instructions) + `references/` (8 reference files) |
| [us-college-consultant-en.zip](us-college-consultant-en.zip) | The skill folder zipped ([download](https://github.com/jyxl0905-oss/us-college-roadmap/raw/main/ai-consultant/en/us-college-consultant-en.zip)) |

## How to use

### 1. Easiest — paste into any AI
1. Open [PROMPT.md](PROMPT.md) and copy all of it.
2. Paste it as the first message of a new chat, then describe your situation. E.g., "I'm in 10th grade and interested in CS. Where do I start?"
3. For more accurate answers, upload [knowledge-all.md](knowledge-all.md) to the same chat.

### 2. ChatGPT — Project
1. Create a new project from the sidebar.
2. Paste [PROMPT.md](PROMPT.md) into the project's **Instructions** field.
3. Add [knowledge-all.md](knowledge-all.md) to the project files.

### 3. Gemini — Skill
1. Download [us-college-consultant-en.zip](us-college-consultant-en.zip) and unzip it.
2. In Gemini on the web (or the Mac app), choose to create a skill → upload, and upload the unzipped `us-college-consultant-en` folder.

### 4. Claude — Skill
1. Download [us-college-consultant-en.zip](us-college-consultant-en.zip) (don't unzip).
2. In Claude, open **Plugins** (older layout: Customize > Skills), then Add → Upload and choose the zip.
3. Code execution / file creation must be on under Settings → Capabilities.

## Before you use it

- **AI can be wrong.** Re-check deadlines, amounts and score requirements on official college pages before you apply.
- **Don't enter personal information.** Name, school name, contact details, passport or account numbers aren't needed.
- **[Official]** in the instructions marks what was confirmed on official college, Common App or government pages; **[Guide]** marks general counseling practice that is not an official rule.
- Each reference file states the date it was checked.
- Uploading to the actual ChatGPT, Gemini and Claude apps has not been tested yet. If a screen differs, method 1 (paste) works everywhere.
- Each service has its own age rules; check its terms.

The English instructions are a translation of the Korean [PROMPT.md](../PROMPT.md); the reference files are generated from the site's English data. Sources are listed in the [Korean README](../README.md#출처) and inside each reference file.
