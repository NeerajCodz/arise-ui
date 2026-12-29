// Compile-only consumer fixture: the root TypeScript check covers public usage.
import { Button, type ButtonProps } from '@arise-ui/ui';

export const formActions = <form>
  <Button type="outline" htmlType="submit">Submit</Button>
  <Button visualType="ghost" htmlType="reset">Reset</Button>
  <Button asChild htmlType="submit"><button>Submit through Slot</button></Button>
  <Button asChild><a href="/settings">Settings</a></Button>
</form>;

export const visualProps = { type: 'outline', visualType: 'outline', asChild: true } satisfies ButtonProps;
// @ts-expect-error Public `type` is styling, native submit uses `htmlType`.
export const incorrectNativeProp = <Button type="submit">Submit</Button>;
// @ts-expect-error Invalid values must not become native form actions.
export const invalidHtmlType = <Button htmlType="outline">Invalid</Button>;
