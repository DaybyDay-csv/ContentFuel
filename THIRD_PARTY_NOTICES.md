# Third-party notices

The rest of this repository is covered by [LICENSE](LICENSE). The components
listed below are ported from third-party open-source software and remain under
their original licenses.

## FewChat

- Upstream: https://github.com/jasonc00person/fewchat
- License: MIT
- Used in: `src/worker.js` (comment ingestion and retry rules, comment sync and
  watermark cursors, DM outbox and queue draining, Meta webhook signature
  validation, inbox layout, pause-on-manual takeover) and in the schema of
  migrations `0002` to `0004`. Each port names the upstream file in a code
  comment.

```
MIT License

Copyright (c) 2026 Jason Cooperson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Development-only dependencies

`wrangler` and `playwright` (`package.json`, `devDependencies`) are used to
develop, test and deploy the Worker. They are not distributed with the
application and keep their own licenses.

## Fonts

Bodoni Moda and Inter are loaded from Google Fonts at run time and are not
distributed with this repository. Both are published under the SIL Open Font
License.
