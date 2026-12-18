Custom marketplaces: API guidelines

This guide is for marketplaces and sales channels that want to list a Bricqer seller's inventory. As a
custom marketplace you:
1. Pull the seller's inventory from a feed, as CSV or JSON Lines.
2. Receive notifications when the inventory or an order changes, so you know when to pull again.
3. Push the orders placed on your marketplace to Bricqer.
   Everything is scoped to a single seller. If you work with several Bricqer sellers, each of them sets you up
   separately and gives you their own keys.

1. Getting set up
   The seller creates a custom marketplace for you in Bricqer, under Settings → Feeds & custom
   marketplaces. They enter:
   Name: your marketplace's name, as the seller will see it.
   Notification URL (optional): where Bricqer sends notifications. Leave it empty if you only want to
   pull the feed.
   Bricqer then generates two keys. They're shown only once, so the seller has to pass them to you
   straight away:
   Key Looks like Used for
   Feed Key Ab3dE6gH.k9LmN0pQr... (41

characters)

Authenticating your requests to the feed and the
Order API

Verification
Key

x7Yz... (32 characters) Verifying that notifications really come from Bricqer

Store both keys as secrets. Bricqer can't show them again: if you lose them, the seller has to create a
new custom marketplace.
The seller can disable your marketplace at any time. While it's disabled, the feed and the Order API reject
your Feed Key and no notifications are sent.

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Checking the seller's setup
Use the status endpoint to check your Feed Key and the seller's settings, e.g. when the seller connects
their shop or before you send orders. It uses the same authentication as the feed.
GET https://{seller-domain}/marketplace/v1/status/
Authorization: FeedKey Ab3dE6gH.k9LmN0pQrStUvWxYz0123456789abcd

{
"currency": "EUR",
"ordersEnabled": true
}

Field Description
currency The seller's currency (ISO 4217). The feed's prices are in this currency, and orders must use

it as well

ordersEnabled Whether the seller has enabled Accept orders for your marketplace, see Orders
A 403 means the Feed Key is invalid or your marketplace was disabled.

2. The inventory feed
   URLs
   The feeds live on the seller's own Bricqer domain, the address they use to log in to Bricqer. There's one
   feed per definition type: lego for LEGO items, and custom for the seller's own custom items, such as
   merchandise or third-party products.
   Feed Format URL
   LEGO CSV https://{seller-domain}/marketplace/v1/feeds/lego.csv
   LEGO JSON Lines https://{seller-domain}/marketplace/v1/feeds/lego.jsonl
   Custom items CSV https://{seller-domain}/marketplace/v1/feeds/custom.csv
   Custom items JSON Lines https://{seller-domain}/marketplace/v1/feeds/custom.jsonl

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Both formats of a feed contain exactly the same data. Pick one and stick with it; pulling both counts twice
towards your rate limits. Only pull the custom items feed if you can list custom items.
Everything below applies to both feeds. The examples use the LEGO feed.
Authentication
Send the Feed Key in the Authorization header:
Authorization: FeedKey Ab3dE6gH.k9LmN0pQrStUvWxYz0123456789abcd
You can also pass it as a query parameter ( ?key=... ), but please only do during testing. Putting the key in
the query parameters may expose it in (proxy) logs and is therefor discouraged.
Full feed vs. selected definitions
Request Returns
GET /marketplace/v1/feeds/lego.csv All available inventory: every definition with

availableQty above 0.

GET /marketplace/v1/feeds/lego.csv?
ids=12,345,678

Only those definitions, including ones that are sold
out.

When you request specific IDs:
You can request at most 300 IDs per request. That's the most a single notification will contain.
A definition that is sold out is still returned. Treat an availableQty of 0 or lower, or an empty
value, as "not available".
In the full feed, a definition that isn't returned is currently sold out. Remove it from your listings.
Filtering the LEGO feed
You can limit the LEGO feed to certain item types and conditions. Each filter takes a comma-separated
list of values, and the filters can be combined with each other and with ids .
Query
parameter

Values Example

legoType P , M , I , S , G , B , C , O (see

legoType )

?legoType=P,M returns only parts and
minifigs

condition N new, U used ?condition=N returns only new items

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

When you filter the full feed, a definition that isn't returned is either sold out or doesn't match your filters.
Only remove listings that match the filters you used.
LEGO feed columns
Each row is one definition: a unique combination of item, color, condition and so on, with its own price
and quantity. It's the unit you should list as one offer.
Column Type Description
id integer The definition's ID. Stable: use it as your key for this offer.
legoType text P part, M minifig, S set, I instructions, G gear, B book, C catalog, O

original box

legoId text The item number, for example 3001 or 75192-1 .
condition text N new, U used
completeness text,
optional

For sets: S sealed, C complete, I incomplete

colorId integer,
optional

Bricqer's own colour ID. This isn't a BrickLink color ID. Use colorName to
map colors to your own.

colorName text,
optional

The colour's name, for example Red

comment text,
optional

The seller's description of this offer

bulkQty integer The item is sold in multiples of this quantity. Usually 1 .
availableQty integer Quantity you can sell. Stock that is already reserved for open orders has been
subtracted, and the seller may hold back part of their stock as a safety margin.

price decimal The seller's unit price, with up to 4 decimals
salePercent integer,
optional

Discount percentage, if this item is on sale

Rows are sorted by id . If you can't match certain information to your own database, such as the color
name, you should ignore the listing; Bricqer users may have set up custom colors.
CSV format
UTF-8, comma-separated, with a header row, and lines ending in \n .

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Values are quoted only when they need to be, and quotes inside values are doubled (standard
CSV).
Comments may contain new lines. The feed writes the newline character as-is and puts double
quotes around the whole field, which is standard RFC 4180 CSV. You might want to test your
parser for these cases.
An empty cell means there's no value.
id,legoType,legoId,condition,completeness,colorId,colorName,comment,bulkQty,availableQty,pric
e,salePercent
12,P,3001,N,,5,Red,,1,40,0.1200,
345,S,75192-1,U,C,,,"Complete, with box",1,1,649.0000,10
JSON Lines format
Content-Type: application/jsonl , in UTF-8. Each line is one JSON object, with the same keys
as the CSV columns.
Numbers are JSON numbers, and missing values are null .
Read the response line by line; it isn't a single JSON array.
{"id" : 12, "legoType" : "P", "legoId" : "3001", "condition" : "N", "completeness" : null,
"colorId" : 5, "colorName" : "Red", "comment" : null, "bulkQty" : 1, "availableQty" : 40,
"price" : 0.1200, "salePercent" : null}
An empty result is an empty response body.
Custom items feed
Custom items are products the seller defines themselves. Each item belongs to a product type, such as
"Apparel" or "Display cases", and the seller decides which attributes a product type has, such as "Size"
or "Material". Attributes therefore differ per seller and per product type, and the seller can add or rename
them at any time.
Each row is one definition, just like in the LEGO feed. Definitions that share a productId are variants of
the same product, for example the same T-shirt in different sizes.
Column Type Description
id integer The definition's ID. Stable: use it as your key for this offer.
productId integer The product this definition is a variant of. Use it to group variants into one

listing.

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Column Type Description
productType text, optional The product type's name, for example Apparel
sku text The product's SKU, as entered by the seller. Shared by all variants of a

product.

description text, optional The product's description
category text, optional The name of the product's category
condition text N new, U used
colorId integer, optional Bricqer's own colour ID, see the LEGO feed
colorName text, optional The colour's name, for example Red
ean text, optional The EAN (barcode) number
weight decimal,
optional

The weight of one item, in grams
comment text, optional The seller's description of this offer
bulkQty integer The item is sold in multiples of this quantity. Usually 1 .
availableQty integer Quantity you can sell, see the LEGO feed
price decimal The seller's unit price, with up to 4 decimals
pictures JSON array The URLs of the item's pictures, main picture first. [] when there are

none.

attributes JSON array The item's attributes, see below. [] when there are none.
Each attribute is an object with:
Key Type Description
attributeId integer The attribute's ID. Stable, even when the seller renames the attribute: use it to map

the seller's attributes to your own.
name text The attribute's name, for example Size
value text The value, for example XL . Always a string, also for numeric attributes.
isVariation boolean true when this attribute tells the variants of a product apart, like a size. false

for attributes that only describe the product, like a material.

pictures and attributes are always JSON arrays, also in the CSV feed: there, the cell contains the
array as JSON text, quoted like any other CSV value. Parse the cell with your JSON parser after reading

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

the CSV. Never split it on commas yourself.
id,productId,productType,sku,description,category,condition,colorId,colorName,ean,weight,comm
ent,bulkQty,availableQty,price,pictures,attributes

4812,377,Apparel,TSHIRT-CLASSIC,Classic logo T-
shirt,Clothing,N,5,Red,8712345678901,180.00,,1,14,19.9500,"

[""https://cdn.bricqer.com/media/item_pictures/0f4c....jpg""]","[{""attributeId"" : 21,
""name"" : ""Size"", ""value"" : ""XL"", ""isVariation"" : true}, {""attributeId"" : 22,
""name"" : ""Material"", ""value"" : ""Cotton"", ""isVariation"" : false}]"
4813,378,Display cases,CASE-S,Small display case,,N,,,,,,1,3,24.5000,[],[]
In JSON Lines, they're regular nested arrays:
{"id" : 4812, "productId" : 377, "productType" : "Apparel", "sku" : "TSHIRT-CLASSIC",
"description" : "Classic logo T-shirt", "category" : "Clothing", "condition" : "N", "colorId"
: 5, "colorName" : "Red", "ean" : "8712345678901", "weight" : 180.00, "comment" : null,
"bulkQty" : 1, "availableQty" : 14, "price" : 19.9500, "pictures" :
["https://cdn.bricqer.com/media/item_pictures/0f4c....jpg"], "attributes" : [{"attributeId" :
21, "name" : "Size", "value" : "XL", "isVariation" : true}, {"attributeId" : 22, "name" :
"Material", "value" : "Cotton", "isVariation" : false}]}
Streaming and caching
The feed is streamed in chunks, so large inventories start arriving quickly. Read it as a stream
rather than waiting for the full body, if your HTTP client supports that.
A feed that stops halfway, for example because of a network problem, ends with an incomplete
HTTP transfer. Your HTTP client reports that as an error. Never treat a broken transfer as a
complete inventory: a truncated full feed would make it look like items have sold out.
Errors
Errors always return a non-200 status code, and are always returned as JSON:
Status Meaning Example body
400 Invalid ids {"ids": ["Must be a comma-separated list of

definition IDs."]}

400 Invalid legoType or condition {"condition": ["Must be a comma-separated list

of: N, U."]}

403 Missing or invalid Feed Key, or the
marketplace is disabled

{"detail": "You do not have permission to
perform this action."}

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Status Meaning Example body

429 Rate limit reached: see the Retry-
After header

{"detail": "Request was throttled. Expected
available in 42 seconds."}

Please keep in mind that authentication failures due to a misconfigured Feed Key quickly locks you out
for a while, so stop and fix the key rather than retrying.

3. Notifications
   If the seller has set a Notification URL, Bricqer sends a POST request to it whenever something changes.
   Requirements for your Notification URL
   It must use https:// on the default HTTPS port.
   It must be reachable on the public internet.
   It must not contain a Basic Auth username or password in the URL. You can use query parameters
   or include a key in the URL itself.
   Bricqer doesn't follow redirects. Give the seller the final URL. Make sure the domain is correct (e.g.
   whether to include www. or not)
   Respond with any 2xx status within 10 seconds. If the response times out, we'll consider it a
   failed notification and retry later.
   Failed notifications are retried when your endpoint can't be reached, times out, or responds with
   429 , 500 , 502 , 503 or 504 . Bricqer first retries 5 times with an incrementing back-off policy
   (after 30 seconds, 1, 2, 4 and 8 minutes). If the notification still fails, Bricqer keeps retrying every 30
   minutes for up to 24 hours, then gives up. Other responses, such as 400 or 404 , aren't retried.
   Pull the full inventory feed regularly as well, so you also catch up after a longer outage: see
   Recommended sync strategy.
   You may receive the same notification more than once, for example when Bricqer retries after
   your endpoint processed the notification but responded too late. Use eventId to recognize and
   skip duplicates.
   Request format
   POST /your/notification/url HTTP/1.1
   Content-Type: application/json
   X-Bricqer-Signature: 3f8a1c...e94b

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

{
"eventId": "0b7c6f1e-9a64-4c3e-8d2b-5f0e1a2b3c4d",
"event": "inventory.updated",
"timestamp": "2026-11-24T14:03:51.123456+01:00",
"details": {...}
}
The body is always a JSON object with:
eventId : a unique ID for this notification (a UUID). It stays the same when Bricqer retries the
notification, so use it to skip duplicates;
event : the event type, see below;
timestamp : when the event happened. It also stays the same when Bricqer retries the notification;
details : an object with event-specific data. May be null.
Ignore events you don't recognise; new ones may be added later.
All dates in notifications and API responses are ISO 8601 with a UTC offset, for example 2026-11-
24T14:03:51.104327+01:00 . Parse dates with an ISO 8601 parser that handles offsets.
Verifying the signature
Every notification carries an X-Bricqer-Signature header. It's the HMAC-SHA256 of the raw request
body, using your Verification Key as the secret, written as a lowercase hexadecimal string.
To verify it:
1. Use the raw bytes of the body exactly as you received them. Don't parse the JSON and serialise it
   again first: that changes the bytes, and the signature won't match.
2. Calculate the HMAC-SHA256 of those bytes, with the Verification Key encoded as UTF-8.
3. Compare the result to the header using a constant-time comparison.
4. Reject the request, for example with a 401 , if the signatures don't match.
   Verification example in Python:
   import hashlib
   import hmac

def is_valid_signature(raw_body: bytes, signature_header: str, verification_key: str) ->
bool:
expected = hmac.new(verification_key.encode(), raw_body, hashlib.sha256).hexdigest()
return hmac.compare_digest(expected, signature_header or '')

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Verification example in JavaScript:
const crypto = require('crypto');
function isValidSignature(rawBody, signatureHeader, verificationKey) {
const expected = crypto.createHmac('sha256',
verificationKey).update(rawBody).digest('hex');
const received = Buffer.from(signatureHeader || '', 'utf8');
return received.length === expected.length &&
crypto.timingSafeEqual(received, Buffer.from(expected, 'utf8'));
}

Event type: inventory.updated
The seller's inventory has changed: stock was added, sold, corrected or restored, a price changed, or an
order came in.
{
"eventId": "0b7c6f1e-9a64-4c3e-8d2b-5f0e1a2b3c4d",
"event": "inventory.updated",
"timestamp": "2026-11-24T14:03:51.123456+01:00",
"details": {
"full": false,
"definitions": {
"lego": [12, 345, 678]
}
}
}

Field Description
full true when too many definitions changed to list (more than 300). Pull the full feed.
definitions The IDs of changed definitions, grouped by definition type. Empty when full is true .
How to handle it:
full is false : request /marketplace/v1/feeds/lego.csv?ids=... with the IDs from
definitions.lego . They always fit in one request.
full is true : request the full feed.
definitions may contain types other than lego , such as custom . Ignore the types you don't
support.

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Notifications are batched. The first change starts a 1-minute window, and every change in that window
is collected into a single notification sent when it closes. After a notification, the next one is sent no
sooner than 5 minutes later, with every change made in the meantime. So:
you receive at most one inventory.updated notification per 5 minutes per seller;
a change is usually announced within about a minute, and up to about 5 minutes later when it
follows shortly after a previous notification.
You should pull the full feed occasionally to make sure you have the latest inventory, even in the case that
you've missed a notification.
Event type: order.updated
An order placed through your marketplace has changed, for example when it was paid, packed or
shipped.
{
"eventId": "5d2e8a90-3f41-4b7c-a6e2-91c0d4f8b7a3",
"event": "order.updated",
"timestamp": "2026-11-24T14:03:51.123456+01:00",
"details": {
"id": 98765,
"orderId": "YOUR-ORDER-1234",
"status": "SHIPPED",
"created": "2026-11-23T11:15:02.481203+01:00",
"modified": "2026-11-24T14:03:51.104327+01:00",
"payment": {
"status": "paid",
"method": "iDEAL",
"paymentDate": "2026-11-23T11:15:00+01:00"
},
"shipping": {
"shippingDate": "2026-11-24T14:03:50.962811+01:00",
"trackingCode": "3SABCD0123456789",
"trackingUrl": "https://example.com/track/3SABCD0123456789"
}
}
}

Field Description
id Bricqer's ID for the order, the same as id in the order response
orderId Your own order ID, as given when the order was created

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Field Description
status The order's status, see Order status
created , modified When the order was created in Bricqer, and when it last changed
payment.status pending , processing or paid , see Payment status
payment.method How the customer paid, or null
payment.paymentDate When the customer paid, or null if they haven't yet
shipping.shippingDate When the seller shipped the order, or null if they haven't yet
shipping.trackingCode The tracking code, or null . If the seller shipped the order in several parcels, this

is the last one.

shipping.trackingUrl A link to track the parcel, or null if there's no tracking code or no known link
Notifications can arrive out of order. Use modified to ignore one that's older than what you already
have.
Order status
status Meaning
PENDING Waiting for you to report the payment.
PROCESSING Waiting for the customer to pay, or the seller is handling the order, e.g. when it's only partly

picked.

READY Paid and ready to be picked.
PAID Paid, picked and ready to be packed.
PICKUP Ready for the customer to collect in the seller's store.
PACKED Picked and packed.
SHIPPED Shipped, or collected by the customer.
COMPLETED The order is finished.
CANCELLED The order was cancelled.
Don't wait for PAID to know whether the customer has paid: a paid order is READY first, and only
becomes PAID once it's fully picked. Use payment.status to check the payment instead.
New statuses may be added. Ignore statuses you don't recognise.

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

You only receive order.updated for orders that belong to your marketplace.
Event Type: order.feedback
The seller left feedback for the customer of an order placed through your marketplace, usually when
shipping it.
{
"eventId": "c41f7b2a-8e5d-4a96-b3c0-2d7e9f1a6b58",
"event": "order.feedback",
"timestamp": "2026-11-24T14:03:51.123456+01:00",
"details": {
"id": 98765,
"orderId": "YOUR-ORDER-1234",
"type": "praise",
"message": "Fast payment, great buyer. Thank you!"
}
}

Field Description
id Bricqer's ID for the order, the same as id in the order response
orderId Your own order ID, as given when the order was created
type praise , neutral or negative
message The seller's feedback message, at most 255 characters
You only receive order.feedback for orders that belong to your marketplace. Feedback is sent once per
posting; if the seller posts feedback again for the same order, you receive another notification.

4. Orders
   When an order is placed on your marketplace, push it to Bricqer. The seller then picks, packs and ships it
   like any other order, and you receive order.updated notifications as its status changes.
   The Order API is off by default: the seller must enable Accept orders for your marketplace first. Until
   then, every order request is rejected with a 403 .

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Request
POST https://{seller-domain}/marketplace/v1/orders
Authorization: FeedKey Ab3dE6gH.k9LmN0pQrStUvWxYz0123456789abcd
Content-Type: application/json

{
"orderId": "YOUR-ORDER-1234",
"currency": "EUR",
"total": "17.30",
"customer": {
"id": "customer-881",
"firstName": "Jane",
"lastName": "Doe",
"email": "jane@example.com",
"phone": "+31612345678",
"street1": "Main Street 1",
"street2": null,
"postalCode": "1234 AB",
"city": "Amsterdam",
"region": null,
"country": "NL"
},
"shipping": {
"name": "Tracked parcel",
"trackTrace": true,
"insurance": false,
"pickUp": false,
"servicePointId": null
},
"batches": [
{
"type": "Lego",
"items": [
{"definitionId": 12, "quantity": 3, "price": "0.12"},
{"definitionId": 845, "quantity": 1, "price": "11.99"}
]
}
],
"costShipping": "4.95",
"costAdditional": "0.00",
"payment": {
"status": "paid",
"method": "iDEAL",
"paymentDate": "2026-11-23T10:15:00Z"

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

},
"enableEmails": false,
"remarks": "Please combine with order YOUR-ORDER-1230",
"customerMessage": "Thanks! Could you pack the minifigures separately?"
}

Field Required Description
orderId Yes Your own order ID. Each order ID can only be imported

once, see Sending an order again.

status No Changes the status of an order you sent before, see
Changing the status. Leave it out or send null to keep
the status. Ignored for new orders. Not case sensitive.
currency Yes Must be the seller's currency, the same as the feed's

prices. Other currencies are rejected.

total No The order total the customer paid. When given, it must
equal the item prices plus costShipping plus
costAdditional , rounded to 2 decimals.
customer Yes The shipping address. firstName , lastName ,
street1 , postalCode , city and country are
required. country is a two-letter ISO code, e.g. NL or
GB .

customer.id No Your ID for the customer, so returning customers are

recognized.

shipping.name Yes, unless
pickUp is
true

The shipping method's name. The seller links each name
to one of their shipping methods once; after that, orders
with the same name use it automatically.

shipping.trackTrace ,
shipping.insurance

No Whether the shipping method is tracked and insured.
Only used for shipping method names Bricqer hasn't
seen before.

shipping.pickUp No true when the customer collects the order in the

seller's store.

shipping.servicePointId No The carrier's service point (e.g. a parcel shop or locker)
the customer chose to have the order delivered to, see
Service points. Can't be combined with pickUp .

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Field Required Description
batches Yes The ordered items, grouped by type . Use the id from
the feed as definitionId . Note: the type is case
sensitive and must be exactly "Lego" to correctly
process.

batches[].items[].price Yes The final price of one item, including VAT and any

discounts.

costShipping Yes The shipping costs the customer paid, including

insurance.

costAdditional No Any other costs the customer paid, e.g. a handling fee.
payment.status Yes pending , processing or paid , see below. Not case

sensitive.

payment.method No How the customer paid, e.g. iDEAL or PayPal .
payment.paymentDate No When the customer paid. Defaults to the time of the

request.

enableEmails No Whether Bricqer may e-mail the customer about this
order: invoices, shipment and pick-up notices. Defaults
to false , so you stay in charge of communicating with
your customer.

remarks No A note for the seller, at most 255 characters.
customerMessage No A message from the customer, of any length. It's shown

to the seller in the order's messages.

Service points
When the customer chose a carrier's service point at checkout, send it as shipping.servicePointId .
The seller still decides how to ship the order; Bricqer uses the ID to preselect the service point when the
seller creates a shipping label with a shipping integration that supports service points. Send it in one of
these formats:
The carrier's own ID for the service point, e.g. "217165" ;
The service point's postal code and name, separated by a space, e.g. "4645BB Some Shop" .
When the service point lies in another country than the customer's address, use the postal code and
name format, prefixed with the service point's two-letter country code and a dash: "{countryCode}-

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

{postalCode} {pickupPointName}" , e.g. "BE-2000 Some Shop" . The postal code must not contain
spaces.
customer stays the customer's own address. Leave servicePointId out, or send null , for orders that
are delivered to the customer's address.
Payment status
payment.status Use when What Bricqer does
pending The customer still has to pay,
e.g. by bank transfer

Sends the customer the invoice to pay, if
enableEmails is true , and waits for the payment.

processing You're still processing the

payment

Waits for you to report that the order was paid.

paid The customer has paid The order is ready to be picked.
Response
201 Created for a new order, or 200 OK when the order was imported before (and is now updated). The
body has the same fields as the details of an order.updated notification, plus the order's currency and
totals:
{
"id": 98765,
"orderId": "YOUR-ORDER-1234",
"status": "READY",
"created": "2026-11-23T11:15:02.481203+01:00",
"modified": "2026-11-23T11:15:02.481203+01:00",
"payment": {"status": "paid", "method": "iDEAL", "paymentDate": "2026-11-
23T11:15:00+01:00"},
"shipping": {"shippingDate": null, "trackingCode": null, "trackingUrl": null},
"currency": "EUR",
"totals": {"subtotal": "12.35", "shipping": "4.95", "additional": "0.00", "total":
"17.30"}
}
totals is Bricqer's own calculation, so you can compare it with yours.
Sending an order again
Sending an order with an orderId you sent before updates it instead of creating a second order, and
Bricqer responds with 200 OK instead of 201 Created . This makes retries safe: if a request times out or

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

fails, simply send it again later.
Only these fields can change:
payment : report a pending or processing order as paid once the customer has paid. A paid
order can't go back to unpaid.
remarks .
customerMessage : a different message is added to the order's conversation.
status : changes the order's status, see below.
Everything else (customer, shipping, items and costs) is ignored on updates. If any of those change, ask
the seller to change the order in Bricqer. The whole order is still validated, though, so send it in full and
unchanged apart from the fields above, otherwise the update is rejected with a 400 .
Changing the status
To change an order's status, send it again with one of the order statuses as status , e.g. "status":
"CANCELLED" to cancel it. Bricqer sets the order's status and responds with 200 OK .
Only the status changes, nothing else happens automatically. E.g. when you cancel an order, the seller
finishes the cancellation in Bricqer, for example by putting the items back in stock and refunding the
customer. And setting SHIPPED doesn't record a shipping date or tracking code.
Only send status when you want to change it. Sending back an older status you received would undo
the seller's progress, e.g. move a PACKED order back to READY .
A new order always gets its status from payment.status , so status is ignored when you send an order
for the first time. Send the order again to change its status.
Errors
Status Meaning
400 The order is invalid and was not imported. The body lists the problems per field, e.g. {"total":
["Does not match the order's items and costs, which add up to 17.30."]} . Common
causes: an unknown definitionId , a different currency , a total that doesn't match, an
unknown country , or a field Bricqer doesn't know ( {"cancelled": ["Unknown field."]} ).
403 The Feed Key is invalid, your marketplace was disabled, or the seller hasn't enabled orders for your
marketplace ( {"detail": "The Order API is disabled for this custom marketplace."} ).
409 The same order is being processed by another request. Try again in a few seconds.
429 Rate limit reached: see the Retry-After header.

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

An order is imported completely or not at all. When an order fails to import, the seller is also notified that
the order couldn't be imported, so they can check it with you.

5. Recommended sync strategy
1. Pull the full feed on a schedule. Once an hour is plenty; once a day is the minimum. This is your
   safety net for missed notifications.
2. On inventory.updated , pull only the changed IDs with ?ids=... , or pull the full feed when full
   is true .
3. Update your listings by id . When you pull the full feed, remove definitions that are missing from
   it. When you pull by ?ids= , remove only the requested IDs that are missing from the response.
4. On order.updated , update the order's status, payment and shipping on your side. Skip the
   notification if its modified is older than the one you already have.
5. On order.feedback , show the seller's feedback on the order or the customer's profile.
6. Respect Retry-After on a 429 , and back off on errors instead of retrying immediately.

6. Rate limits
   Successful feed requests are limited per seller:
   Limit Per minute Per hour
   Per Feed Key 5 30
   With the strategy above (one hourly pull, plus one pull per notification), you make at most about 13
   requests per hour and 2 per minute, comfortably within these limits.
   You're likely to hit them if you:
   poll the feed every few minutes instead of relying on notifications;
   retry immediately on errors or timeouts;
   have several workers that each pull for the same notification;
   pull both the CSV and JSON Lines feeds.
   Order requests have their own limits, separate from the feed:

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

Limit Per minute Per hour
Per Feed Key 10 100
Per seller, across all their marketplaces 20 200
Status requests are limited separately as well:
Limit Per minute Per hour
Per Feed Key 10 60
When you hit a limit, you get a 429 with a Retry-After header that tells you how many seconds to
wait.

7. Quick reference

# Full feed, CSV

curl -H "Authorization: FeedKey $FEED_KEY" "https://{seller-
domain}/marketplace/v1/feeds/lego.csv"

# Selected definitions, JSON Lines

curl -H "Authorization: FeedKey $FEED_KEY" "https://{seller-
domain}/marketplace/v1/feeds/lego.jsonl?ids=12,345,678"

# Push an order
curl -X POST -H "Authorization: FeedKey $FEED_KEY" -H "Content-Type: application/json" \
-d @order.json "https://{seller-domain}/marketplace/v1/orders"
# Check the seller's setup
curl -H "Authorization: FeedKey $FEED_KEY" "https://{seller-domain}/marketplace/v1/status/"

Feed URLs /marketplace/v1/feeds/lego.csv ,
/marketplace/v1/feeds/lego.jsonl
Order URL POST /marketplace/v1/orders
Status URL GET /marketplace/v1/status/
Authentication Authorization: FeedKey <Feed Key>
Selected definitions ?ids=1,2,3 (at most 300)

info@bricqer.com

IBAN: NL28 INGB 0675 0295 97
BIC: INGBNL2A

KVK: 84854022
VAT: NL863414898B01

Philitelaan 57-301
5617AK Eindhoven
The Netherlands

LEGO feed filters ?legoType=P,M , ?condition=N
Notification signature X-Bricqer-Signature : HMAC-SHA256 of the raw body, keyed with the

Verification Key, lowercase hex

Notification events inventory.updated , order.updated , order.feedback
Notification delivery POST , HTTPS on port 443, no redirects, 10-second timeout, retried on network

errors, 429 and 5xx for up to 24 hours

inventory.updated
frequency

At most once per 5 minutes; full: true above 300 changed definitions