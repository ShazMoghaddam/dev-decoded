# Security policy

## Reporting a problem

If you find a security issue, such as a way to make a page run code it shouldn't, please report it privately through [GitHub's private vulnerability reporting](https://github.com/ShazMoghaddam/dev-decoded/security/advisories/new) rather than opening a public issue.

You can expect a reply within a week.

## What's in scope

dev, decoded. is a static site. It has no server code, no accounts, no cookies and no analytics, and it sends nothing anywhere. It makes no requests to other sites: even the fonts are served from this repository.

Things that are in scope:

- Text from the address bar (search terms, cron expressions, regex patterns) being run as code, or shown as HTML when it should be plain text.
- A pattern that freezes the regex page despite the time limit.
- A problem with the npm packages in `package.json`. These are only used to test the site and build its images and PDFs. None of them ship to visitors.

The only data the site keeps is your theme choice, saved in your own browser's `localStorage`.

## Supported versions

Only the latest version on `main` is supported.
