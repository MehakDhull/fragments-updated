# Fragments API Integration Tests with Hurl

# Health Check
GET http://localhost:8080/v1/fragments/health
HTTP 200
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.data.status" == "ok"
jsonpath "$.data.author" exists
jsonpath "$.data.version" exists

# Test Authentication Required
GET http://localhost:8080/v1/fragments
HTTP 401

# Test Invalid Bearer Token
GET http://localhost:8080/v1/fragments
Authorization: Basic user1
HTTP 401

# Test Valid Authentication - Get Empty Fragments List
GET http://localhost:8080/v1/fragments
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.data.fragments" isCollection

# Create a Text Fragment
POST http://localhost:8080/v1/fragments
Authorization: Bearer user1
Content-Type: text/plain
```
This is a test fragment
```
HTTP 201
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "text/plain"
jsonpath "$.fragment.id" exists
jsonpath "$.fragment.size" == 23
[Captures]
text_fragment_id: jsonpath "$.fragment.id"

# Get Fragment Metadata
GET http://localhost:8080/v1/fragments/{{text_fragment_id}}
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.data.fragment.id" == "{{text_fragment_id}}"
jsonpath "$.data.fragment.type" == "text/plain"

# Get Fragment Data
GET http://localhost:8080/v1/fragments/{{text_fragment_id}}/data
Authorization: Bearer user1
HTTP 200
[Checks]
body == "This is a test fragment"

# Create a JSON Fragment
POST http://localhost:8080/v1/fragments
Authorization: Bearer user1
Content-Type: application/json
```
{"message": "Hello, world!", "type": "greeting"}
```
HTTP 201
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.fragment.type" == "application/json"
[Captures]
json_fragment_id: jsonpath "$.fragment.id"

# Get JSON Fragment Data
GET http://localhost:8080/v1/fragments/{{json_fragment_id}}/data
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.message" == "Hello, world!"
jsonpath "$.type" == "greeting"

# Create a Markdown Fragment
POST http://localhost:8080/v1/fragments
Authorization: Bearer user1
Content-Type: text/markdown
```
# Hello World

This is a **test** fragment with *emphasis*.
```
HTTP 201
[Captures]
markdown_fragment_id: jsonpath "$.fragment.id"

# Convert Markdown to HTML
GET http://localhost:8080/v1/fragments/{{markdown_fragment_id}}/data.html
Authorization: Bearer user1
HTTP 200
[Checks]
body contains "<h1>Hello World</h1>"
body contains "<strong>test</strong>"
body contains "<em>emphasis</em>"

# Convert Markdown to Plain Text
GET http://localhost:8080/v1/fragments/{{markdown_fragment_id}}/data.txt
Authorization: Bearer user1
HTTP 200
[Checks]
body contains "Hello World"
body contains "test"
body not contains "#"
body not contains "**"

# Update Text Fragment
PUT http://localhost:8080/v1/fragments/{{text_fragment_id}}
Authorization: Bearer user1
Content-Type: text/plain
```
This is an updated fragment
```
HTTP 200
[Checks]
jsonpath "$.status" == "ok"
jsonpath "$.data.fragment.size" == 28

# Verify Updated Fragment
GET http://localhost:8080/v1/fragments/{{text_fragment_id}}/data
Authorization: Bearer user1
HTTP 200
[Checks]
body == "This is an updated fragment"

# Get All Fragments (should have 3)
GET http://localhost:8080/v1/fragments
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.data.fragments" count == 3

# Get Expanded Fragments
GET http://localhost:8080/v1/fragments?expand=1
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.data.fragments" isCollection
jsonpath "$.data.fragments[0]" isObject

# Test Unsupported Media Type
POST http://localhost:8080/v1/fragments
Authorization: Bearer user1
Content-Type: application/pdf
```
fake pdf content
```
HTTP 415

# Test Unsupported Conversion
GET http://localhost:8080/v1/fragments/{{markdown_fragment_id}}/data.pdf
Authorization: Bearer user1
HTTP 415

# Test Content-Type Mismatch on Update
PUT http://localhost:8080/v1/fragments/{{text_fragment_id}}
Authorization: Bearer user1
Content-Type: application/json
```
{"error": "wrong type"}
```
HTTP 400

# Delete Fragment
DELETE http://localhost:8080/v1/fragments/{{json_fragment_id}}
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.status" == "ok"

# Verify Fragment Deleted
GET http://localhost:8080/v1/fragments/{{json_fragment_id}}
Authorization: Bearer user1
HTTP 404

# Test Delete Non-existent Fragment
DELETE http://localhost:8080/v1/fragments/non-existent-id
Authorization: Bearer user1
HTTP 404

# Final Fragment Count (should have 2 after deletion)
GET http://localhost:8080/v1/fragments
Authorization: Bearer user1
HTTP 200
[Checks]
jsonpath "$.data.fragments" count == 2
