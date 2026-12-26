# Customer files go through the API into a private storage bucket

Customers send files of up to 50 MB for Print Orders. They are kept in a Railway storage bucket, not in PostgreSQL, because they would make the database and its backups large.

- The API passes each file on as it arrives, in both directions. Uploading straight to the bucket was rejected: it needs a list of exact web addresses, and each Tenant has its own. A signed link for downloads was rejected, because whoever has the link can use it without signing in. The price is some extra network traffic of the API.
- Files can be private, such as ID cards. The API deletes them after the end of the day, and the bucket deletes what is left after 2 days.
- Files come from strangers. The API checks their size and kind, never opens them, and always sends them as a download. It does not scan for viruses, so the shop PC needs its own protection.
- The bucket speaks S3. Development and tests use a small S3 server in `docker-compose.yml`.
