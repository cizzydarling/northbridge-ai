import {useEffect,useRef,useState} from 'react';
export default function useConfirmation(){
 const [pending,setPending]=useState(null),dialog=useRef(null),cancel=useRef(null),resolve=useRef(null),trigger=useRef(null);
 useEffect(()=>{if(pending){dialog.current?.showModal();cancel.current?.focus();}},[pending]);
 useEffect(()=>()=>{resolve.current?.(false);},[]);
 function finish(answer){dialog.current?.close();resolve.current?.(answer);resolve.current=null;setPending(null);trigger.current?.focus();}
 function confirm(options){if(resolve.current)return Promise.resolve(false);trigger.current=document.activeElement;return new Promise(done=>{resolve.current=done;setPending(options);});}
 const confirmation=pending?<dialog className="commercial-dialog" ref={dialog} aria-labelledby="confirmation-title" aria-describedby="confirmation-body" onCancel={e=>{e.preventDefault();finish(false);}}><h2 id="confirmation-title">{pending.title}</h2><p id="confirmation-body">{pending.body}</p><footer><button type="button" ref={cancel} onClick={()=>finish(false)}>{pending.cancel}</button><button type="button" className="danger" onClick={()=>finish(true)}>{pending.action}</button></footer></dialog>:null;
 return {confirm,confirmation};
}
