import React,{useEffect,useMemo,useState} from "react";
import "./identity.css";

const localCompanyLogos={
  "chime.com":"company-chime.png",
  "deel.com":"company-deel.png",
  "gusto.com":"company-gusto.png",
  "humaninterest.com":"company-human-interest.png",
  "mercury.com":"company-mercury.png",
  "moderntreasury.com":"company-modern-treasury.png",
  "plaid.com":"company-plaid.png",
  "ramp.com":"company-ramp.png",
  "rippling.com":"company-rippling.png",
  "stripe.com":"company-stripe.png"
};

const companyDomainMap={
  "ramp":"ramp.com","highradius":"highradius.com","block":"block.xyz","chargebee":"chargebee.com","klarna":"klarna.com",
  "sofi":"sofi.com","nubank":"nubank.com","brex":"brex.com","revolut":"revolut.com","monzo":"monzo.com",
  "wise":"wise.com","adyen":"adyen.com","stripe":"stripe.com","plaid":"plaid.com","checkout-com":"checkout.com",
  "marqeta":"marqeta.com","airwallex":"airwallex.com","chime":"chime.com","mercury":"mercury.com","payoneer":"payoneer.com",
  "philips":"philips.com","razorpay":"razorpay.com","udemy":"udemy.com","freshworks":"freshworks.com","browserstack":"browserstack.com",
  "gusto":"gusto.com","rippling":"rippling.com","modern-treasury":"moderntreasury.com","deel":"deel.com","human-interest":"humaninterest.com"
};

export const contactAvatarMap={
  "anita-rao":"priya-sharma.png",
  "marcus-lee":"kenji-watanabe.png",
  "priya-nair":"meera-krishnan.png",
  "tom-becker":"tom-fletcher.png",
  "sara-klein":"hannah-berg.png",
  "devin-park":"alan-prescott.png",
  "lena-fischer":"claire-donovan.png",
  "owen-wright":"ryan-mitchell.png",
  "maya-shah":"divya-menon.png",
  "lucas-martin":"marco-ferrari.png",
  "neha-kapoor":"rebecca-hall.png",
  "james-wilson":"chris-dalton.png",
  "sofia-rossi":"sofia-duarte.png",
  "arjun-mehta":"arun-nair.png",
  "emma-chen":"aria-novak.png",
  "noah-williams":"sam-whitfield.png",
  "isabel-garcia":"elena-vasquez.png",
  "ethan-brown":"daniel-cohen.png",
  "aisha-khan":"hana-sato.png",
  "daniel-kim":"mark-sullivan.png"
};

const avatarPool=[
  "alan-prescott.png","aria-novak.png","arun-nair.png","chris-dalton.png","claire-donovan.png",
  "daniel-cohen.png","divya-menon.png","elena-vasquez.png","hana-sato.png","hannah-berg.png",
  "kenji-watanabe.png","marco-ferrari.png","mark-sullivan.png","meera-krishnan.png","priya-sharma.png",
  "rebecca-hall.png","ryan-mitchell.png","sam-whitfield.png","sofia-duarte.png","tom-fletcher.png"
];

const slug=value=>String(value||"").trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const normalizeDomain=value=>String(value||"").trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").split("/")[0];
const initials=value=>String(value||"?").trim().split(/\s+/).map(part=>part[0]).join("").slice(0,2).toUpperCase();
const hash=value=>Array.from(String(value||"")).reduce((total,char)=>((total*31)+char.charCodeAt(0))>>>0,0);

export function getCompanyLogoSource(company){
  const domain=normalizeDomain(company?.domain||companyDomainMap[slug(company?.company||company?.name)]);
  const supplied=company?.logo;
  if(supplied)return `assets/${supplied}`;
  if(localCompanyLogos[domain])return `assets/${localCompanyLogos[domain]}`;
  if(!domain)return null;
  // Reuse the deterministic favicon provider already approved by the prototype.
  return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(`https://${domain}`)}&sz=64`;
}

export function getContactAvatarSource(person){
  if(person?.avatar)return `assets/${String(person.avatar).replace(/^assets\//,"")}`;
  const key=slug(person?.name);
  const asset=contactAvatarMap[key]||avatarPool[hash(key)%avatarPool.length];
  return asset?`assets/avatars/${asset}`:null;
}

function IdentityImage({source,className,alt="",fallback,innerClass=""}){
  const [status,setStatus]=useState(source?"loading":"failed");
  useEffect(()=>setStatus(source?"loading":"failed"),[source]);
  const content=<>{fallback}{source&&status!=="failed"&&<img src={source} alt={alt} loading="lazy" decoding="async" onLoad={()=>setStatus("loaded")} onError={()=>setStatus("failed")}/>}</>;
  return <span className={`${className}${status==="loaded"?" is-loaded":""}`}>{innerClass?<span className={innerClass}>{content}</span>:content}</span>;
}

export function CompanyLogo({company,row,size="table",className=""}){
  const record=company||row||{};
  const name=record.name||record.company||"Company";
  const source=useMemo(()=>getCompanyLogoSource(record),[record.company,record.domain,record.logo,record.name]);
  return <IdentityImage source={source} className={`company-logo-frame identity-${size} ${className}`.trim()} innerClass="company-logo-inner" fallback={<span className="company-logo-fallback" aria-hidden="true">{initials(name)}</span>} alt=""/>;
}

export function PersonAvatar({person,row,size="table",className=""}){
  const record=person||row||{};
  const name=record.name||"Person";
  const source=useMemo(()=>getContactAvatarSource(record),[record.name,record.avatar]);
  return <IdentityImage source={source} className={`person-avatar-frame identity-${size} ${className}`.trim()} fallback={<span className="person-avatar-fallback" aria-hidden="true">{initials(name)}</span>} alt=""/>;
}

export const identityInventory={
  localCompanyDomains:Object.keys(localCompanyLogos),
  mappedContacts:Object.keys(contactAvatarMap),
  avatarAssets:avatarPool
};
