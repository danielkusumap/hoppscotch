import { getDefaultRESTRequest } from "@hoppscotch/data"
import { describe, expect, test } from "vitest"
import { runTestScript } from "~/web"
import { TestResponse } from "~/types"

const defaultRequest = getDefaultRESTRequest()

const sampleHeaders = [
  { key: "content-type", value: "application/json" },
  { key: "x-custom", value: "hello" },
]

const sampleJSONResponse: TestResponse = {
  status: 201,
  body: JSON.stringify({ ok: true, msg: "success" }),
  rawBody: new TextEncoder().encode(
    JSON.stringify({ ok: true, msg: "success" })
  ).buffer,
  headers: sampleHeaders,
  statusText: "Created",
  responseTime: 123,
}

const sampleTextResponse: TestResponse = {
  status: 200,
  body: new TextEncoder().encode("Plaintext response"),
  rawBody: new TextEncoder().encode("Plaintext response"), // Uint8Array, not .buffer!
  headers: [{ key: "content-type", value: "text/plain" }],
  statusText: "OK",
  responseTime: 240,
}

const sampleBinaryResponse: TestResponse = {
  status: 200,
  body: new Uint8Array([65, 66, 67]), // "ABC"
  rawBody: new Uint8Array([65, 66, 67]).buffer,
  headers: [{ key: "content-type", value: "application/octet-stream" }],
  statusText: "OK",
  responseTime: 15,
}

describe("hopp.response", () => {
  test("hopp.response.statusCode should return the status", () => {
    expect(
      runTestScript(`console.log(hopp.response.statusCode)`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleJSONResponse,
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [expect.objectContaining({ args: [201] })],
      })
    )
  })

  test("hopp.response.statusText should return the status text", () => {
    expect(
      runTestScript(`console.log(hopp.response.statusText)`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleJSONResponse,
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [expect.objectContaining({ args: ["Created"] })],
      })
    )
  })

  test("hopp.response.responseTime should return the response time", () => {
    expect(
      runTestScript(`console.log(hopp.response.responseTime)`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleJSONResponse,
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [expect.objectContaining({ args: [123] })],
      })
    )
  })

  test("hopp.response.headers should return all headers", () => {
    expect(
      runTestScript(`console.log(hopp.response.headers)`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleJSONResponse,
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [
          expect.objectContaining({
            args: [expect.arrayContaining(sampleHeaders)],
          }),
        ],
      })
    )
  })

  test("hopp.response.body.asText returns response text", () => {
    expect(
      runTestScript(`console.log(hopp.response.body.asText())`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleTextResponse,
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [
          expect.objectContaining({
            args: ["Plaintext response"],
          }),
        ],
      })
    )
  })

  test("hopp.response.body.asJSON returns parsed object for JSON response", () => {
    expect(
      runTestScript(
        `
        const obj = hopp.response.body.asJSON()
        console.log(obj.ok, obj.msg)
        `,
        {
          envs: { global: [], selected: [] },
          request: defaultRequest,
          response: sampleJSONResponse,
        }
      )
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [
          expect.objectContaining({
            args: [true, "success"],
          }),
        ],
      })
    )
  })

  test("hopp.response.body.asJSON throws for invalid JSON", () => {
    expect(
      runTestScript(`hopp.response.body.asJSON()`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: sampleTextResponse, // text, not JSON
      })
    ).resolves.toBeLeft()
  })

  test("hopp.response.body.bytes returns response as Uint8Array", () => {
    expect(
      runTestScript(
        `
        const bytes = hopp.response.body.bytes()
        console.log(Array.from(bytes))
        `,
        {
          envs: { global: [], selected: [] },
          request: defaultRequest,
          response: sampleBinaryResponse,
        }
      )
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [expect.objectContaining({ args: [[65, 66, 67]] })],
      })
    )
  })

  test("hopp.response.body.asText decodes binary utf-8 body as string", () => {
    expect(
      runTestScript(`console.log(hopp.response.body.asText())`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: {
          ...sampleBinaryResponse,
          body: new Uint8Array([72, 101, 108, 108, 111]), // "Hello"
          headers: [{ key: "content-type", value: "application/octet-stream" }],
        },
      })
    ).resolves.toEqualRight(
      expect.objectContaining({
        consoleEntries: [expect.objectContaining({ args: ["Hello"] })],
      })
    )
  })

  test("hopp.response.body.asJSON throws error for invalid JSON body", () => {
    expect(
      runTestScript(`hopp.response.body.asJSON()`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        response: {
          ...sampleJSONResponse,
          body: "not a json!",
          headers: [{ key: "content-type", value: "application/json" }],
        },
      })
    ).resolves.toBeLeft()
  })

  test("hopp.response throws exception on unsupported platforms", () => {
    // Simulate response being undefined (impossible in prod, but possible in fallback)
    expect(
      runTestScript(`console.log(hopp.response.statusCode)`, {
        envs: { global: [], selected: [] },
        request: defaultRequest,
        // @ts-expect-error intentionally undefined
        response: undefined,
      })
    ).resolves.toBeLeft()
  })
})
