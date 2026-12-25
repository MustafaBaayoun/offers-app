import { AccountScreen } from "../../../lib/AccountScreen";
import { BusinessForm } from "../../../lib/BusinessForm";
import { useBusiness } from "../../../lib/business";

export default function BusinessAccount() {
  const { business, reload } = useBusiness();
  return <AccountScreen><BusinessForm business={business} onSaved={reload} /></AccountScreen>;
}
