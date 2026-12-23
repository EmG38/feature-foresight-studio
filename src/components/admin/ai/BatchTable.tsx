import type { ComponentProps } from "react";
import { ApplicantTable } from "./ApplicantTable";

/**
 * The open role's list in AI mode: every row of the batch (up to 50), with no scrolling of its
 * own. Only the page scrolls, and the columns fit the width.
 */
export function BatchTable(props: ComponentProps<typeof ApplicantTable>) {
  if (props.people.length === 0) return null;
  return <ApplicantTable {...props} fit />;
}
