# Version 1 needs internet, but is built to add offline sales later

Sales cannot be recorded while the internet is down; they are written on paper and entered later. To allow offline cash Sales later without a rewrite, the web app is an installable PWA, records get their IDs on the device, and resending a record must not create a duplicate. Syncing every feature offline was rejected as too much work.
