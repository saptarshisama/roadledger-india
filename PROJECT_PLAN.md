# Release plan

The next local edition follows the [phase 2 research and review plan](docs/phase2/PLAN.md). See [the handover](docs/phase2/REPORT.md) for verified outcomes, unresolved evidence and the next priorities. The original plan follows.

The release unit is a locally runnable, evidence-backed Indian roads atlas. The first cohort is purposive. Users must be able to trace a financial figure from a map selection to an original disclosure and distinguish a contractual right from actual cash. No upstream service is required to browse. External deployment needs separate authorisation.

## Dependencies

```mermaid
graph LR
 D0 --> R1 --> G1
 D0 --> B1 --> G1
 D0 --> Q1 --> G1
 D0 --> U1 --> G1
 G1 --> B2 --> B3 --> I1
 G1 --> R2 --> R3 --> I1
 G1 --> R4 --> R3
 G1 --> R5 --> I1
 G1 --> U2 --> U3 --> I1
 G1 --> S1 --> I1
 I1 --> Q2 --> Q3 --> F1 --> Q4 --> Q5 --> L1
 F1 --> Q6 --> L1
```

G1 gates implementation on live evidence, signed-off accounting rules and technical design. Critical path runs from source feasibility through claim extraction, ingestion, integration, independent source and contract checks, remediation and final review. Tests and source sampling start as interfaces land. Reassign available slots at review gates. WORK QUEUE is TASK_BOARD.md.

## Staffing and risks

Four simultaneous agents including the director are available. Research, engineering/CTO and independent audit report to the director. This occupies the full quota. Each lead splits work into specialties sequentially inside its slot. Audit remains separate from data entry and implementation. Cross-review code instead of attributing multiple independent sign-offs to a single person. Release gates apply to the tested scope. Prefer a representative cohort to an unverified national inventory. Do not reclassify uncertain positions, finance at closure, undated fees or missing recipients.

## Execution changes

After the backend handover, one available slot went to R4 for a public construction and borrowing sample. R5 combined a separate parliamentary series with the director's map work. The engineering lead returned for Q5 and a separate reviewer took Q6 for Windows packaging. The director scheduled these specialists directly under the four-slot limit. No recursive pool was available while all slots were occupied. The audit team ran adverse tests on each integrated draft. Final acceptance required a second import with the same digest, source review, negative tests, a clean build, working browser journeys, specialist and technical review, and independent verification of the extracted viewer.

See the [final board](TASK_BOARD.md) and [release review](FINAL_REPORT.md) for actual outcomes. Public hosting remains outside this release.

