import { NuqsAdapter } from "nuqs/adapters/react";

import QueryTabs from "./components/tabs/QueryTabs";
import { TABS } from "./constants/tabs";

function App() {
  return (
    <div>
      <NuqsAdapter>
        <QueryTabs initialTab="summary" paramkey="tab" tabs={TABS} />
      </NuqsAdapter>
    </div>
  );
}

export default App;
