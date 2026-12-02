---
"borges-bibliography-builder": patch
---

**Lookups name Borges to the services they ask.** When Borges looks up an arXiv ID, PMID, PMCID, ISBN, library catalog number, Internet Archive item, or DataCite DOI, its request now carries the User-Agent `BorgesBibliographyBuilder (WordPress plugin; +https://wordpress.org/plugins/borges-bibliography-builder/)` instead of WordPress's default, which names your site's address but not the software asking. arXiv's robot detection had begun refusing some of these lookups with HTTP 403, and arXiv, NCBI, and Open Library all ask API clients to identify themselves. Your site's address is no longer sent. A site with its own arrangement with a provider, or that wants to add a contact address, can change the header with the new `bibliography_builder_resolver_user_agent` filter.
