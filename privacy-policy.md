# Kaburé Privacy Policy

Last updated: December 27, 2026

## Responsible party and contact

Kaburé is provided by **José Rubens Oliveira**. For privacy
questions or requests, contact `kabure.contato@gmail.com`.

## Data accessed and purpose

When the popup opens, Kaburé checks the active tab's URL locally to enable
export only on a Skoob bookshelf page. This URL check is not sent anywhere.

After the user gives consent and starts an export, Kaburé temporarily accesses:

- The Skoob user ID in the bookshelf URL and the `tokenClient` session cookie,
  which is used to authenticate the bookshelf request.
- Bookshelf and bibliographic information returned by Skoob, such as book
  titles, authors, editions, publishers, publication years, page counts,
  reading statuses, ratings, and completion dates.
- Skoob book pages, which Kaburé checks for ISBN-10, ASIN, and ISBN-13 values.

This information is used only to create a CSV file compatible with Maratona
App's import format at the user's request.

## Processing and sharing

Requests are made directly by the browser to Skoob:

- The `tokenClient` token is sent in the authorization header to
  `prd-api.skoob.com.br` to retrieve the bookshelf. The Skoob user ID is also
  included in that request.
- Book pages are requested from `www.skoob.com.br` to look up bibliographic
  identifiers.

Kaburé does not operate a server that receives this information. It does not
send the token or bookshelf data to the Kaburé developer, Maratona App,
advertisers, or analytics services. Skoob receives the requests needed to
provide its API and book pages, subject to Skoob's own terms and privacy
policies.

Kaburé also displays an optional link to Ko-fi. If the user opens it, that
visit is subject to Ko-fi's privacy policy. Kaburé does not include the
session token or bookshelf data in the link.

## Storage and retention

Kaburé does not save the token, bookshelf data, or CSV in persistent extension
storage or on its own server. Data and the generated CSV are held temporarily
in browser memory so the export can continue after the popup closes and the
user can download the file. The temporary data is released when the offscreen
export document is terminated, for example when Chrome is closed or the
extension is reloaded or disabled. A new export replaces the previous
temporary CSV.

To avoid asking for consent on every export, Kaburé stores the accepted policy
version locally. This preference does not include the session token or
bookshelf data. Unchecking the consent box removes it; a new policy version
requires renewed consent.

When the CSV is downloaded, Chrome saves it according to the user's download
settings. The user controls that file and any later sharing or import.

## Security

Connections to Skoob use HTTPS. The token is used only to authenticate the
Skoob API request; Kaburé does not display it or intentionally write it to
logs. Extension access is limited to the Skoob domains needed for the
bookshelf and book-page requests.

## Permissions

Kaburé uses access to the active tab and script injection to identify the
bookshelf page and read the session cookie after the user initiates an export.
It uses an offscreen document to continue an export after the popup closes
and prepare the CSV. Network access is limited to the Skoob domains described
above.

## Changes and contact

This policy may be updated if Kaburé's features or data practices change.
Updates will be published with a revised date. For questions or privacy
requests, use the contact information listed above.
