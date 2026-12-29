# Contributing to Markdown Highlighter

Thanks for helping. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to help

- **Report a bug** or **suggest a feature** with the [issue forms](https://github.com/soupler-oss/markdown-highlighter/issues/new/choose). One problem per issue.
- **Test it on Windows or Linux** and tell us what you find: so far it has only been used on macOS.
- **Improve the docs.**

For anything bigger than a small fix, open an issue first, so we can agree on the approach before you build it.

**Security problems are never reported in public.** Follow [SECURITY.md](SECURITY.md).

## Making a change

1. Fork the repository and branch from `develop`: `<type>/<short-slug>`, for example `fix/lost-list-scroll`.
2. Set up and test as described in [`L4-001`](docs/L4-infrastructure/L4-001-local-dev-setup-v1.md), including `bash bin/install-hooks.sh`.
3. Open the pull request against `develop` and fill in the template. Checks read its `## Docs update` block, so keep that format. `main` only receives `develop`.
4. The maintainer reviews and merges. Nobody else can merge or push to `develop` or `main`.

## What we look for

- **Title and commits** are [Conventional Commits](https://www.conventionalcommits.org): `fix(anchor): keep highlights in reordered lists`. No AI attribution in commits or pull requests.
- **`pnpm test` and `bash bin/statutory-integrity.sh` pass**, and a behaviour change has a test that fails without it.
- **Docs come first.** Update the document that owns the change (`L2` for what it does, `L3` for how it works), its row in the layer's registry, and `CHANGELOG.md`, in the same pull request.
- **These stay true:** the `.md` file is never written to, a highlight is never dropped silently, no program runs in the background, and nothing is sent anywhere.

## License of contributions

Contributions are licensed under the [Apache License 2.0](LICENSE), as described in its section 5. Only submit work you have the right to submit.
