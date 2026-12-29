# Security policy

## Supported versions

Only the latest release gets fixes.

## Reporting a vulnerability

**Please don't open a public issue.** Report it privately on GitHub: <https://github.com/soupler-oss/markdown-highlighter/security/advisories/new>

Include what an attacker can do, the steps or a document that shows it, and your versions of the extension, VS Code and operating system. We'll acknowledge it and reply with a fix or an explanation as soon as we can. Please give us reasonable time before you talk about it publicly.

## What counts

The extension shows documents you may not have written, and saves text from them. The most interesting problems are:

- a document that runs a script, or makes the extension act without a click;
- a document or path that makes it read or write files it shouldn't;
- saved highlights that other users of the computer can read.
