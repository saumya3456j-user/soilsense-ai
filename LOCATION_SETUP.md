# Free location search setup

Field Sampling uses OpenStreetMap Nominatim for India-only place search and reverse geocoding. No API key or billing account is required.

The app requests search and reverse-geocoding data directly from `nominatim.openstreetmap.org`. It:

- filters search results with `countrycodes=in`
- verifies the returned country code is `in`
- requires valid coordinates and a place identifier
- debounces typing and limits autocomplete requests
- displays OpenStreetMap attribution

Nominatim is a public service with usage limits and a usage policy. It is suitable for this low-volume college project, but it is not guaranteed for high traffic or commercial availability. Applications should send a clear HTTP identifier/user-agent where server-side usage applies and avoid rapid repeated requests.
