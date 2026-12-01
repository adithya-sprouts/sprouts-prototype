import React,{useEffect,useRef,useState} from "react";
import {BeautifulPromptBar} from "../beautiful-ui/Savant";
import {Badge,Button,CentralIcon} from "../shadcn/ui";
import {SavantOrb} from "./SavantOrb";

const EXAMPLE_SEARCHES=[
  "FinTech companies in the US hiring RevOps",
  "Series B+ fintechs that recently changed their outbound stack",
  "Companies similar to Razorpay with 1k–10k employees",
  "Companies in the news for a data breach this quarter",
];

const RECENT_SEARCHES=[
  {query:"Enterprise fintech · US · Series B+",meta:"Accounts · 214 matches · Yesterday"},
  {query:"Pricing-page visitors with RevOps leaders",meta:"Contacts · 86 matches · Mon"},
  {query:"Lookalikes of the last 5 wins",meta:"Accounts · 48 matches · 6 Sep"},
];

export default function DiscoverZeroState({searching=false,committedQuery="",onSearch,onStop,onSearchByFilters}){
  const [prefill,setPrefill]=useState(null);
  const [focused,setFocused]=useState(false);
  const uploadRef=useRef(null);
  useEffect(()=>{if(!searching&&committedQuery)setPrefill({text:committedQuery,key:`restore-${Date.now()}`})},[searching,committedQuery]);
  const upload=file=>{if(file)onSearch(`Uploaded list · ${file.name}`)};

  if(searching)return <div className="sh-discover-zero is-working">
    <div className="sh-gs-searching" role="status" aria-live="polite">
      <div className="sh-gs-searching-title"><SavantOrb state="thinking" size={44} label="Savant is interpreting the search"/><div><span>GLOBAL SEARCH</span><h1>Shaping your market</h1><p>“{committedQuery}”</p></div></div>
      <div className="sh-gs-progress-list">
        <span className="is-complete"><i><CentralIcon name="filters/check" size={12}/></i><strong>Interpreted your ask</strong><small>Accounts · standard research</small></span>
        <span className="is-active"><i/><strong>Applying structured criteria</strong><small>Firmographics, hiring and market signals</small></span>
        <span><i/><strong>Ranking by ICP fit</strong><small>Rows land as evidence is checked</small></span>
      </div>
      <Button variant="ghost" size="sm" onClick={onStop}>Cancel search</Button>
    </div>
  </div>;

  return <div className="sh-discover-zero">
    <div className="sh-discover-zero-inner">
      <header className="sh-gs-landing-header">
        <span className="sh-gs-identity"><CentralIcon name="magnifying-glass" size={17}/></span>
        <div><span>DISCOVER</span><strong>Global Search</strong></div>
        <Badge>43.6M accounts · 204.9M contacts</Badge>
      </header>

      <section className="sh-gs-landing-main">
        <div className="sh-discover-zero-hero">
          <div className="sh-gs-hero-kicker"><SavantOrb state={focused?"thinking":"idle"} size={30} label="Savant"/><span>Savant understands the market you describe</span></div>
          <h1>Who are you looking for?</h1>
          <p>Start with a sentence. Sprouts turns it into criteria you can inspect, edit, and act on.</p>
        </div>

        <div className="sh-discover-zero-composer">
          <BeautifulPromptBar
            context={{workspace:"Discover",tab:"Accounts",filters:0,selected:0}}
            onSend={onSearch}
            busy={false}
            onStop={onStop}
            prefill={prefill}
            placeholder="FinTech companies in the US hiring RevOps"
            submitLabel="Search"
            busyLabel="Stop search"
            submitText="Search"
            onFocusChange={setFocused}
          />
        </div>

        <div className="sh-gs-start-options" aria-label="Other ways to start">
          <Button variant="ghost" size="sm" onClick={onSearchByFilters}><CentralIcon name="filter-descending-sort" size={14}/><span><strong>Search by filters</strong><small>Build precise criteria</small></span><CentralIcon name="chevron-right" size={12}/></Button>
          <Button variant="ghost" size="sm" onClick={()=>uploadRef.current?.click()}><CentralIcon name="archive-1" size={14}/><span><strong>Upload a list</strong><small>CSV or spreadsheet</small></span><CentralIcon name="chevron-right" size={12}/></Button>
          <input ref={uploadRef} type="file" accept=".csv,.xlsx,.xls,.tsv" hidden onChange={event=>upload(event.target.files?.[0])}/>
        </div>
      </section>

      <div className="sh-zero-secondary">
        <section className="sh-example-searches" aria-labelledby="try-searches-title">
          <div className="sh-gs-section-title"><span id="try-searches-title">Sprouts recommends</span><small>Based on your ICP</small></div>
          <div>{EXAMPLE_SEARCHES.map(search=><button type="button" key={search} onClick={()=>onSearch(search)}><CentralIcon name="magnifying-glass" size={14}/><span>{search}</span><CentralIcon className="sh-suggestion-arrow" name="chevron-right" size={13}/></button>)}</div>
        </section>
        <section className="sh-gs-recents" aria-labelledby="recent-searches-title">
          <div className="sh-gs-section-title"><span id="recent-searches-title">Recent searches</span><Button variant="link" size="sm" onClick={onSearchByFilters}>All searches</Button></div>
          <div>{RECENT_SEARCHES.map(item=><button type="button" key={item.query} onClick={()=>onSearch(item.query)}><span><strong>{item.query}</strong><small>{item.meta}</small></span><CentralIcon name="chevron-right" size={13}/></button>)}</div>
        </section>
      </div>
    </div>
  </div>;
}
