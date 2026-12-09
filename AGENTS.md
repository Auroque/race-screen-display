# Authentication
- Defer auth-event validation to a new task, not a microtask, so Auth releases its session lock before getUser runs.
- Validate the operator password against the runtime secret before provisioning or synchronizing an operator account; never store credentials in client code.
- Resolve an existing operator Auth account before creating one and repair its profile after secret validation; a missing profile does not imply a missing account.