# Authentication
- Defer auth-event validation to a new task, not a microtask, so Auth releases its session lock before getUser runs.
- Validate the operator password against the runtime secret before provisioning or synchronizing an operator account; never store credentials in client code.