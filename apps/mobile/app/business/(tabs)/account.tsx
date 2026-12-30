import { planName } from "@offers/shared";
import { AccountScreen } from "../../../lib/AccountScreen";
import { BusinessForm } from "../../../lib/BusinessForm";
import { useBusiness } from "../../../lib/business";
import { useApp } from "../../../lib/session";
import { Txt, formatDay } from "../../../lib/ui";

export default function BusinessAccount() {
  const { b } = useApp();
  const { business, plan, reload } = useBusiness();
  // Plans are sold only on the website. Google Play does not let the app sell them, or point to another way to pay.
  return (
    <AccountScreen>
      {plan && <Txt>{`${b.currentPlan}: ${planName[plan.plan]}. ${b.until} ${formatDay(plan.paidUntil.toISOString())}.`}</Txt>}
      <BusinessForm business={business} onSaved={reload} />
    </AccountScreen>
  );
}
