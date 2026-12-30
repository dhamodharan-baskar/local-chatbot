# Local Qwen Coding Assistant

A VS Code extension that adds an AI coding chat to your editor. It can explain your code, plan changes and edit your files.

The AI model (Qwen) runs on your own computer through [Ollama](https://ollama.com). With the default settings, your code is not sent to a cloud service, and you need no account or API key.

**Contents**

1. [What it can do](#what-it-can-do)
2. [How the code is organised](#how-the-code-is-organised)
3. [Install](#install)
4. [How to use it](#how-to-use-it)
5. [Tips for better answers](#tips-for-better-answers)
6. [Settings](#settings)
7. [Troubleshooting](#troubleshooting)
8. [Current limits](#current-limits)
9. [For developers](#for-developers)

## What it can do

- **Answer questions** about the file you are working on and your other open files.
- **Edit your code**, after you allow it. It can change existing files and create new ones.
- **Plan first**: describe the steps for a change without writing the code.
- **Read files you give it**: code, text, Markdown, JSON, PDFs and images.
- **Follow your rules** from a Markdown file, such as your team's coding style.

## How the code is organised

### What happens when you ask a question

1. You type a question in the chat (`media/chat.js`).
2. The extension receives it (`chatViewProvider.ts`). The first time, it asks whether Qwen may edit your code (`workspaceEditor.ts`).
3. It collects your active file, selected code, open files, attachments and mentioned files (`chatService.ts`).
4. It combines them with your question into messages for the model (`promptBuilder.ts`).
5. It sends them to Ollama and shows the answer as it is written (`ollamaClient.ts`).
6. If editing is allowed, it finds the changes in the answer (`fileEdits.ts`), then applies and saves them (`workspaceEditor.ts`).

### Files

**Main folder**

| File | What is inside |
|---|---|
| `package.json` | Describes the extension to VS Code: name, commands, settings, the sidebar icon and build scripts |
| `tsconfig.json` | TypeScript compiler options |
| `.vscodeignore` | Files left out of the installable package |
| `.vscode/` | Lets you start the extension with `F5` and compile in the background |
| `ollama-extenstion.md` | The original project brief |
| `docs/faster-local-qwen.pdf` | Reference document; the extension does not use it |

**`src/`: the extension, written in TypeScript**

| File | What is inside |
|---|---|
| `extension.ts` | The starting point. Creates all the parts and connects them |
| **`chat/`** | **Decides what to send to the model and reads what comes back** |
| `chat/chatService.ts` | Handles one question: collects context, builds the messages, streams the answer |
| `chat/promptBuilder.ts` | The instructions given to Qwen, and the code that fits your files into the model's limited space |
| `chat/fileEdits.ts` | Finds the changes in Qwen's answer and applies them to a file's text |
| `chat/mentions.ts` | Finds `@file` mentions and ranks file suggestions |
| `chat/attachments.ts` | Types describing an attached file |
| `chat/chatContext.ts` | Types describing open files, selected code and the chat mode |
| **`editor/`** | **Reads from and writes to VS Code and your files** |
| `editor/workspaceEditor.ts` | Asks for edit permission, checks file paths, applies and saves changes |
| `editor/editorContextCollector.ts` | Reads the active file, the selection and other open files |
| `editor/workspaceFiles.ts` | Lists project files for `@` suggestions and reads the mentioned ones |
| `editor/attachmentPicker.ts` | Opens the file picker |
| `editor/attachmentReader.ts` | Reads a text file, image or PDF, and rejects unsupported types |
| `editor/pdfText.ts` | Gets the text out of a PDF |
| `editor/pdfWorker.ts` | Does the PDF work in a separate thread, so VS Code stays responsive |
| **`llm/`** | **Talks to the AI model** |
| `llm/chatModel.ts` | Describes what any AI model must provide, so Ollama could be replaced later |
| `llm/ollamaClient.ts` | Sends messages to Ollama and reads the streamed answer |
| **`webview/`** | **Connects the chat panel to the extension** |
| `webview/chatViewProvider.ts` | Receives messages from the chat panel and sends results back |
| `webview/chatHtml.ts` | The HTML of the chat panel |
| `webview/messages.ts` | The list of messages the panel and the extension can exchange |
| **`commands/`** | **Command Palette commands** |
| `commands/chatCommands.ts` | Open Chat, Attach Files, Read Markdown Instructions, Explain Selection |
| `commands/editCommands.ts` | Edit File and Summarize Changes. Both are unfinished placeholders |
| **`config/`** | **Settings** |
| `config/settings.ts` | Reads the settings and their default values |
| **`test/`** | **Automated tests** |
| `test/fileEdits.test.ts` | Finding and applying code changes |
| `test/promptBuilder.test.ts` | Building the messages for the model |
| `test/mentions.test.ts` | `@file` mentions and suggestions |
| `test/ollamaClient.test.ts` | Streaming and error messages from Ollama |
| `test/pdfText.test.ts` | Reading PDFs |

**`media/`: what you see in the chat panel**

| File | What is inside |
|---|---|
| `chat.js` | Chat behaviour: sending questions, showing answers, `/` commands |
| `menu.js` | The suggestion list for `/` and `@` |
| `loader.js` | The waiting animation |
| `chat.css` | Colours and layout, based on your VS Code theme |
| `icon.svg` | The sidebar icon |

`out/`, `node_modules/` and the `.vsix` file are generated. Do not edit them by hand.

## Install

You need [VS Code](https://code.visualstudio.com) 1.106 or newer, [Node.js](https://nodejs.org) 20 or newer, and [Ollama](https://ollama.com).

### 1. Get the AI model

Start Ollama, then run this in a terminal. The download is about 9 GB.

```bash
ollama pull qwen2.5-coder:14b
```

To ask about images, also install the vision model:

```bash
ollama pull qwen2.5vl:7b
```

To check that Ollama is running, use the command below. It should list your models.

```bash
curl http://127.0.0.1:11434/api/tags
```

### 2. Build the extension

In this project's folder:

```bash
npm install
npx @vscode/vsce package --skip-license
```

This creates `local-qwen-coding-assistant-0.1.0.vsix`. If someone already gave you this file, skip this step.

### 3. Install it in VS Code

1. Open the Command Palette: `Cmd+Shift+P` on Mac, `Ctrl+Shift+P` on Windows and Linux.
2. Run **Extensions: Install from VSIX...** and choose the `.vsix` file.
3. Run **Developer: Reload Window**.

A hexagon icon with `>_` appears in the bar on the left. If it does not, right-click that bar and tick **Local Qwen**.

To update later, repeat steps 2 and 3.

## How to use it

### Ask your first question

1. Open your project folder in VS Code, then open the file you want to ask about.
2. Click the `>_` hexagon icon on the left.
3. Type a question and press `Enter`. Use `Shift+Enter` for a new line.
4. Choose how Qwen should reply:
   - **Edit code**: Qwen may change your files.
   - **Answer in text**: Qwen only replies in the chat.

The first answer is slower, because the model has to load.

Your choice is kept until you close or reload VS Code. To change it sooner, click **Edits code** or **Text only** at the top of the chat.

### Let Qwen edit your code

> **Before you start:** commit your work to Git or make a backup. Changes are saved to your files straight away, without showing you a preview.

Ask for a change, for example: *"Add a 30 second timeout to the fetch call in @src/api.ts"*.

- **✓ Edited** lists the changed files. They open in tabs so you can review them.
- **✗ Edit failed** means the change did not fit your code. Nothing from that answer was applied.
- To undo a change to an existing file, click in the file and press `Cmd+Z` (Mac) or `Ctrl+Z`, then save.
- A file that already had unsaved work is changed but not saved.
- Qwen can only edit files inside the open folder, and never Git's own `.git` files.

### Give Qwen more information

| To do this | Do this |
|---|---|
| Ask about certain lines | Select them in the editor, then ask |
| Mention a project file in one question | Type `@` and part of its name |
| Attach files to every question | Click **Attach files**, or type `/attach`. Click **×** to remove one |
| Give Qwen rules to follow | Type `/instructions` and choose a Markdown file |

Your active file and other open files are included automatically. PDFs need selectable text, so scans do not work. Word and Excel files are not supported.

### Chat commands

| Command | What it does |
|---|---|
| `/plan` | Turns on plan mode: Qwen describes the steps and never edits files |
| `/plan <question>` | Turns on plan mode and asks the question |
| `/exit` | Turns plan mode off |
| `/attach` | Attaches files |
| `/instructions` | Attaches a Markdown file as rules |

### Command Palette

Search for **Local Qwen** to find **Open Chat**, **Attach Files**, **Read Markdown Instructions** and **Explain Selection**.

Avoid **Edit File** and **Summarize Changes** for now. They are unfinished: Edit File only adds a fixed comment line to the end of your file. To edit code, ask in the chat.

## Tips for better answers

**1. Put everything in one question.** Qwen does not remember earlier messages. Follow-ups such as "now fix it" or "yes, do that" will not work, so repeat what you need.

**2. Be specific.** Say which file, what should change and what must stay the same.

| Instead of | Try |
|---|---|
| "Fix this" | "`getUser` in @src/users.ts crashes when the id is missing. Return `null` instead." |
| "Make it better" | "Split `processOrder` into smaller functions. Keep its behaviour the same." |
| "Write tests" | "Write tests for `slugify` in @src/slug.ts. Cover empty text and symbols." |

**3. Mention every file involved.** Qwen does not search your project. If you rename a function, mention the files that use it too.

**4. Close files you do not need.** Space is limited: by default, about 40,000 characters for all files together. Anything beyond that is cut off, starting with your other open files.

**5. Ask for one small change at a time.** Small changes are faster and more likely to fit your code.

**6. Plan large changes first.** Use `/plan`, review the steps, then turn plan mode off and ask for each step separately. Include the details of the step, because Qwen will not remember the plan.

**7. Paste the full error message** when something is broken, and say what you expected to happen.

**8. Keep your rules in a file.** If you often repeat things like "use TypeScript strict mode", put them in a Markdown file and add it with `/instructions`.

**9. If an edit fails, ask again.** Name the exact function, or select the lines first.

**10. Always check the result.** Qwen can make mistakes. Read the changes and run your tests.

## Settings

Open Settings (`Cmd+,` or `Ctrl+,`) and search for **Local Qwen**.

| Setting | Default | What it does |
|---|---|---|
| `localQwen.model` | `qwen2.5-coder:14b` | The model that answers |
| `localQwen.visionModel` | `qwen2.5vl:7b` | The model used when a question includes images |
| `localQwen.ollamaUrl` | `http://127.0.0.1:11434` | Where Ollama runs. If you point this at another computer, your code is sent there |
| `localQwen.contextTokens` | `16384` | How much the model can read at once. Higher fits more files but uses more memory. The limit for `qwen2.5-coder` is 32768 |
| `localQwen.maxContextCharacters` | `30000` | Most characters read from one file |
| `localQwen.includeActiveFile` | `true` | Include the file you are working on |
| `localQwen.includeOpenFiles` | `true` | Include your other open files |
| `localQwen.maxOpenFiles` | `10` | Most other open files to include |

## Troubleshooting

| Problem | What to do |
|---|---|
| "fetch failed" | Ollama is not running. Start it and ask again |
| "Model ... is not installed" | Run the `ollama pull` command shown in the message |
| Answers are slow | Close files you do not need, or use a smaller model: run `ollama pull qwen2.5-coder:7b` and set `localQwen.model` to that name |
| "the code to replace was not found" | Qwen misquoted your code. Ask again, or select the lines first |
| "the code to replace occurs 2 times" | Name the function or place you mean |
| "open a folder first" | Use **File > Open Folder**. Qwen cannot edit a single file opened on its own |
| Qwen answers but does not edit | Check that the top of the chat says **Edits code** and that plan mode is off |

## Current limits

Qwen cannot yet:

- remember earlier messages in the chat
- search your whole project by itself
- run terminal commands or tests
- show a preview before it changes a file
- delete or rename files

## For developers

```bash
npm install       # install dependencies
npm run compile   # compile TypeScript into out/
npm test          # compile and run all tests
```

Press `F5` in VS Code to try the extension in a separate test window. Reload that window after changing code. After changing `package.json`, close it and press `F5` again.

Two rules keep the code easy to test and change:

- `chat/` and `llm/` do not use VS Code itself, so their tests run without it.
- Only `extension.ts` creates the main parts and connects them.

If you change a message in `src/webview/messages.ts`, update `media/chat.js` to match.
