export default function CommercialHeader({eyebrow,title,children,actions}){
 return <header className="commercial-header"><div>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{children&&<p>{children}</p>}</div>{actions&&<nav>{actions}</nav>}</header>;
}
