import { Bench } from "tinybench";
import { parseURL, withQuery } from "../src";

const bench = new Bench({ time: 100 });

const urlExamples = [
  "http://foo.com/foo?test=123#token",
  "https://example.com/path/to/resource?a=1&b=2&c=3",
  "/local/path?query=value#section",
  "http://localhost:3000/api/v1/users?page=1&limit=50",
  "https://cdn.example.com/assets/images/logo.svg",
];

const queryExamples = [
  { input: "/foo?page=a", query: { token: "secret" } },
  { input: "/foo?bar=1&baz=2", query: { foo: "x", bar: "y" } },
  { input: "http://a.com?v=1", query: { x: 2, y: "hello world" } },
  { input: "/?test", query: { foo: 0, baz: true, qux: null } },
  { input: "/?a=1&b=2&c=3", query: { d: "4", e: 5.5 } },
];

for (const url of urlExamples) {
  bench.add(`parseURL: ${url.slice(0, 40)}...`, () => {
    parseURL(url);
  });
}

for (const { input, query } of queryExamples) {
  bench.add(`withQuery: ${input} + ${JSON.stringify(query)}`, () => {
    withQuery(input, query);
  });
}

await bench.run();

console.table(bench.table());
