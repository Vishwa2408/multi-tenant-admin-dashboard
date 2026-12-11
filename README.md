# MultiTenant Admin Dashboard

A mock enterprise multi-tenant administration dashboard built with Next.js, React and TypeScript. The application allows organizations to manage employees, control access through role-based permissions, handle concurrent updates and import employee records in bulk.

---

## 1. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Application framework and App Router |
| React 19 | Component-based UI |
| TypeScript | Type safety and maintainability |
| Tailwind CSS | Responsive UI styling |
| Zustand | Client-side authentication state |
| TanStack Query | Server state, caching and mutations |
| Axios | Centralized HTTP client |
| React Hook Form | Form state and submission handling |
| Joi | Schema-based validation |
| Papa Parse | CSV parsing and data extraction |
| Lucide React | UI icons |

## 2. Why These Technologies?

### Next.js instead of plain React

Next.js provides more than client-side rendering. Its App Router gives us:

- File-based routing and layouts.
- Server Components and Client Components.
- Server-side **API** route handlers.
- Server-side authentication and authorization.
- Better separation between server-only and client-side code.

A plain React application would require additional routing and backend/**API** infrastructure. Next.js allows us to implement the mock application within one project.

### TypeScript instead of JavaScript

TypeScript helps prevent common errors involving employee records, **API** responses, roles, permissions and form data.

We use shared interfaces and types to maintain consistent contracts across components, services and **API** routes.

### TanStack Query instead of managing API data with useState

TanStack Query manages server state, including:

- **API** request lifecycle.
- Loading and error states.
- Caching and cache invalidation.
- Background refetching.
- Mutation handling.
- Optimistic updates and rollback.

Using only `useState` and `useEffect` would require manually implementing caching, request coordination, loading states and stale-response handling.

### Zustand instead of React Context for application state

Zustand provides lightweight global state management with minimal boilerplate.

We use it for client-side authentication state and session-related UI information.

TanStack Query and Zustand serve different purposes:

- TanStack Query manages server state.
- Zustand manages client-side application state.

### Axios instead of native fetch

Native `fetch` is sufficient for simple **HTTP** requests, but Axios provides useful features for a centralized **API** client:

- Request and response interceptors.
- Consistent error handling.
- Configurable request timeout.
- Shared request configuration.
- Convenient request cancellation support.

We use a centralized Axios client so **API** errors and mock network conditions can be handled consistently.

### React Hook Form instead of manually managing form state

React Hook Form reduces unnecessary re-renders and simplifies form state management.

It provides:

- Field registration.
- Validation integration.
- Submission handling.
- Error management.
- Dirty-state tracking.

This is useful for employee creation and editing forms.

### Joi instead of manual validation

Joi provides reusable schema-based validation.

Instead of repeating validation conditions across forms and **API** routes, we can define shared rules for fields such as:

- First and last name.
- Email.
- Department.
- Designation.
- Employee role.
- Employment status.

This makes validation easier to maintain and keeps validation rules consistent.

---

## 3. CSV Import: Why Papa Parse?

We use **Papa Parse** for **CSV** parsing instead of writing a custom **CSV** parser or simply splitting file contents using JavaScript string methods.

### Why not use `split(*,*)` or simple string parsing?

A **CSV** file is not always a simple comma-separated list.

For example:

```csv firstName,lastName,email,department Aarav,Mehta,[aarav@example.com](mailto:aarav@example.com),Engineering Riya,Shah,[riya@example.com](mailto:riya@example.com),*Product, Design* ```

The department value in the second record contains a comma but belongs to one field.

A simple implementation such as:

```ts const rows = csvText.split(*\n*); const columns = rows.map((row) => row.split(*,*)); ```

would incorrectly split that department into two columns.

It also does not correctly handle all common **CSV** formatting cases, including:

- Quoted fields.
- Commas inside quoted values.
- Escaped double quotes.
- Newlines inside quoted fields.
- Different line endings.
- Empty rows and fields.
- Header extraction.

We would need to implement and maintain these parsing rules ourselves.

### Why Papa Parse?

Papa Parse is a dedicated **CSV** parsing library that already handles these cases.

We use it because it provides:

1. **Reliable parsing:** Correctly handles quoted fields, commas and escaped characters.
2. **Header support:** Converts **CSV** records into objects using their column names.
3. **Empty-row handling:** Supports skipping empty lines.
4. **Error reporting:** Provides parsing errors that can be surfaced to users.
5. **Large-file support:** Supports streaming and worker-based parsing options when needed.
6. **Maintainability:** Avoids maintaining a custom **CSV** parsing implementation.

### How our CSV import workflow works

The import process is separated into distinct stages:

## File selection and file-type/size validation.

## CSV parsing using Papa Parse. ## Header extraction. ## Automatic column mapping suggestions. ## Manual column mapping when CSV headers differ. ## Conversion into the application's employee data structure. ## Preview and row-level validation. ## Duplicate email detection. ## Import processing with progress tracking. ## Cancellation and retry of unsuccessful records. ## Final import summary.

### Why column mapping is necessary

Different organizations may export employee information using different column names.

For example:

| Uploaded CSV header | Application field |
|---|---|
| Given Name | firstName |
| Surname | lastName |
| Work Email | email |
| Team | department |
| Job Title | designation |

Column mapping allows users to import files without manually changing their original **CSV** headers.

### Why retry is important

Consider an import containing 10,**000** employee records.

Suppose the mock **API** fails after 7,**000** successful imports.

The application should preserve those successful records and retry only failed or pending records.

This prevents duplicate employee creation and unnecessary reprocessing.

We use deterministic failure injection through:

```env MOCK_IMPORT_FAIL_AFTER=**7000** ```

This scenario will be included in our testing.

---

## 4. Getting Started

### Requirements

- Node.js
- npm

### Installation

```bash npm install ```

### Development server

```bash npm run dev ```

Open [http://localhost:**3000**.](http://localhost:**3000**.)

### Production verification

```bash npm run typecheck npm run lint npm run build npm run start ```

---

## 5. Demo Accounts

All demo accounts use the password:

`MultiTenant@**123**`

| Role | Email | Permissions |
|---|---|---|
| Super Admin | [aarav.mehta@yopmail.com](mailto:aarav.mehta@yopmail.com) | Manage users across organizations and switch organizations |
| Organization Admin | [olivia.bennett@yopmail.com](mailto:olivia.bennett@yopmail.com) | Manage Northstar Digital Labs employees |
| Viewer | [riya.shah@yopmail.com](mailto:riya.shah@yopmail.com) | Read-only access to Northstar Digital Labs |
| Organization Admin | [daniel.kim@yopmail.com](mailto:daniel.kim@yopmail.com) | Manage Meridian Business Systems employees |
| Viewer | [sofia.martinez@yopmail.com](mailto:sofia.martinez@yopmail.com) | Read-only access to Meridian Business Systems |

These are mock demonstration accounts, not real production credentials.

---

## 6. Application Architecture

The project follows a feature-oriented structure with separate responsibilities for UI, **API** communication, business logic and server-side services.

### Separation of responsibilities

- Components handle presentation and user interactions.
- Feature hooks manage feature-specific queries and mutations.
- **API** routes expose the application's mock endpoints.
- Server services implement business rules.
- Authorization helpers enforce access control.
- The mock database stores organizations, users, employees and import jobs.
- Shared TypeScript types define data contracts.

---

## 7. Authentication and Authorization

The application supports three roles.

### Super Admin

- Access multiple organizations.
- Switch the active organization.
- Manage users across organizations.

### Organization Admin

- Access only their own organization.
- Create, update and delete employees.
- Perform permitted bulk operations.
- Import employees.

### Viewer

- Read-only employee access.
- Cannot perform employee mutations or imports.

### Session management

The mock authentication implementation uses:

- **HTTP**-only session cookies.
- Server-side session validation.
- Eight-hour session expiry.
- Logout and session invalidation.
- Client-side handling of unauthorized responses.
- Redirection to login after session expiry.

The session store is in-memory and is intended for this mock assignment, not a distributed production deployment.

### Tenant isolation

Organization access is checked on the server side.

The application does not rely only on frontend button visibility or route restrictions. **API** and service-level authorization checks are used to prevent unauthorized cross-tenant reads and mutations.

---

## 8. Mock Database

The application initializes two organizations with 5,**000** employees each, providing 10,**000** mock employee records.

### Mock employee role distribution

- 98% Viewer.
- 2% Organization Admin.
- At least one Organization Admin per organization.

These are mock-data assumptions, not permanent business rules.

Super Admin accounts are separate and are not included in employee records.

---

## 9. Employee Management

The employee management module supports:

- Server-style pagination.
- Sorting.
- Debounced search.
- Organization, role, status and department filters.
- **URL**-synchronized table state.
- Employee creation.
- Employee editing.
- Employee deletion.
- Row selection.
- Bulk deletion.
- Optimistic updates and rollback.
- Version-based conflict detection for concurrent edits.

### Handling concurrent updates

Employee records maintain a version value.

When an administrator updates a record, the expected version is checked against the latest server-side version.

If another administrator has already updated the same employee, the stale update is rejected with a conflict response instead of silently overwriting the newer data.

---

## 10. Mock API Resilience

The development **API** client supports simulated network delays, offline conditions, timeouts and **HTTP** errors.

Optional `.env.local` configuration:

```env NEXT_PUBLIC_MOCK_API_DELAY_MIN_MS=**100** NEXT_PUBLIC_MOCK_API_DELAY_MAX_MS=**1800** NEXT_PUBLIC_MOCK_API_ERROR_RATE=0.05 NEXT_PUBLIC_MOCK_API_TIMEOUT_RATE=0.02 NEXT_PUBLIC_MOCK_API_OFFLINE=false ```

Set error and timeout rates to `0` and delays to `0` for normal development.

These simulations happen client-side before the request is sent. They do not simulate a server committing a mutation and subsequently losing its response.

---

## 11. Error Handling

The application includes:

- Route-level error boundary.
- Global error boundary.
- Not-found page.
- Session-expiry handling.
- Centralized **API** error normalization.
- Recovery handling for chunk-loading errors.

---

## 12. Testing Strategy

Testing is an important part of this assignment because the application must handle large datasets, concurrent updates, authorization boundaries and network failures.

The planned automated testing stack is:

- Vitest for unit tests.
- React Testing Library for component and integration tests.

### Planned unit and integration test coverage

- Authentication and session handling.
- Role-based access control.
- Cross-tenant data isolation.
- Employee **CRUD** operations.
- Search, sorting, filtering and pagination.
- Form validation.
- Optimistic update rollback.
- Concurrent editing and version conflicts.
- **CSV** parsing and column mapping.
- Duplicate email detection.
- Import cancellation and retry.
- **API** error handling.

Automated test setup and execution are part of the remaining project verification work.

---

## 13. Technical Assumptions and Limitations

- The application uses a mock server-side in-memory database.
- Data persistence across server restarts is not guaranteed.
- The mock session store is intended for a single-server demonstration.
- Client-side network simulations do not replace real server-side failure testing.
- Mock employee role percentages are demonstration assumptions.
- The application does not represent a production identity provider or persistent database deployment.

---

## 14. Submission Details

- Repository **URL**: To be added.
- Deployed application **URL**: To be added, if available.
- Demo video **URL**: To be added.

**Temporary Demo Login Access:** For demonstration convenience, the login page includes a dropdown containing the available demo accounts. Select an account from the dropdown to automatically fill in the login form, instead of manually copying and pasting the demo credentials. This is a temporary demo-access feature and does not replace the application's authentication or authorization checks.
