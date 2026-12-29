# SDK and Class Library Guide

The user meets your library through autocomplete, a short example, and a type error. The public surface is the interface. Everything public is a promise.

## Principles

- **Write the caller's code first.** Start with the program you wish you could write for the three most common tasks. Design types that make it compile.
- **Simple things simple, complex things possible.** The first call needs almost nothing. Advanced control is there, but nobody meets it before they need it.
- **One method, one job.** The name says all of it. No mode flags that turn it into a different method.
- **Hide the machinery.** Connections, retries, batching, tokens, and wire formats stay inside. Callers never pass one internal object to another, or call things in a set order to make them work.
- **One obvious way.** Two ways to do the same thing means every reader must learn both.
- **Make wrong code look wrong.** Use types and names so that mistakes fail while writing, not while running.
- **Feel native.** Follow the language's own idioms for naming, errors, async, cleanup, and iteration, even when SDKs in several languages differ as a result.
- **Small and deep.** A few types that each do a lot beat many that pass work along. Small means less for the caller to do, not fewer methods. If leaving something out makes every caller write the same loop, bookkeeping, or cleanup, it belongs in the library.

## Decide Once, Use Everywhere

| Topic | Default |
|---|---|
| Entry point | One client or one main function, usable with only what cannot be guessed |
| Arguments | Required ones first; optional ones named, with defaults that suit most callers |
| Names | The caller's vocabulary; verbs for actions, nouns for values |
| Errors | The language's normal mechanism, with types callers can tell apart and messages that name the fix |
| Async, cancellation, timeouts | One consistent model, with a sensible default timeout |
| Pagination and streaming | The language's own iteration (`for await`, generators, `IEnumerable`) |
| Large inputs | Accept the language's lazy sequences, and do the batching, limits, and resuming inside |
| Finding things again | Accept the caller's own key wherever an ID is accepted, so that they have nothing extra to store |
| Testing | A fake that callers can pass in place of the real client, without a network |
| Escape hatch | One way to reach lower-level behavior, clearly named |
| Internal code | Not exported at all, rather than exported with a warning |

## Shape

```ts
// First use: only what cannot be guessed
const notify = new Notify({ apiKey });
await notify.send({ to: "ana@example.com", text: "Your order shipped" });

// More control: the same call, one more field
await notify.send({ to, text, sendAt: tomorrow });

// Failure: tells you which case it is, and what to do
try {
  await notify.send({ to: "ana@", text });
} catch (error) {
  if (error instanceof InvalidRecipientError) showFieldError(error.message);
  else throw error;
}
```

The second example grows out of the first. If the next step means rewriting the first, change the design.

## Explaining It

Right after the first example, define the few nouns the library uses, one sentence each, then list "You want to" beside the call that does it. A reader should know what exists before reading about any part.

## Classes

- Use a class when there is state or a lifetime to manage. Otherwise use a function.
- An object is ready to use once it is constructed. No required `init()` afterwards.
- Prefer composition. Allow inheritance only where you have designed and documented it.
- Return values people can print, compare, and serialize.
- Ask for the least you need, and return the most specific type you can keep promising.

## Limits

- First successful call in five lines or fewer, including setup
- At most three required arguments; beyond that, use a named object
- At most about seven methods on a type before you ask whether it is two types
- Every public name has a real use in an example

## Habits to Avoid

- `Manager`, `Helper`, `Util`, `Processor`, and `Service` names that do not say what the thing does
- Bare boolean arguments: `send(message, true, false)`
- Builders and factories where a plain constructor would do
- One options object with thirty fields and unclear combinations
- Interfaces with a single implementation, exported in case they are needed
- Third-party types in public signatures
- Setup steps that must happen in an unstated order
- Errors that all share one class, or failures that only appear in logs

## Checks

- Write complete programs for first use, the most common task, and one failure. Each compiles against the designed types.
- Autocomplete on the main object shows what most people need, and little else.
- Remove each public name in turn. If no example breaks, it should not be public.
- Write the code callers need around the library for a large job, a changed plan, and a test. Move what repeats inside.
- Combinations that can never work fail to compile, where the language allows it.
- Adding the next planned feature breaks no existing caller.
