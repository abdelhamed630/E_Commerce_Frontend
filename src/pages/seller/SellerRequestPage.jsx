import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI as authService } from "../../services/api";

export default function SellerRequestPage() {
  const navigate = useNavigate();
  const [form,setForm]=useState({store_name:"",description:"",national_id:"",phone:""});
  const [errors,setErrors]=useState({});
  const [loading,setLoading]=useState(false);
  const [success,setSuccess]=useState(false);
  const [apiErr,setApiErr]=useState("");

  const ch=e=>{setForm(p=>({...p,[e.target.name]:e.target.value}));setErrors(p=>({...p,[e.target.name]:""}));setApiErr("");};

  const validate=()=>{
    const e={};
    if(!form.store_name.trim()) e.store_name="Required";
    if(form.description.length<20) e.description="Min 20 characters";
    if(!/^\d{14}$/.test(form.national_id)) e.national_id="Must be 14 digits";
    if(!/^01[0-9]{9}$/.test(form.phone)) e.phone="Invalid Egyptian number";
    return e;
  };

  const submit=async e=>{
    e.preventDefault();const errs=validate();if(Object.keys(errs).length){setErrors(errs);return;}
    setLoading(true);
    try{await authService.sellerRequest(form);setSuccess(true);}
    catch(err){setApiErr(err.response?.data?.detail||"Something went wrong.");}
    finally{setLoading(false);}
  };

  if(success) return(
    <div style={{minHeight:"100vh",background:"var(--c-bg)",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div className="card anim-scale-in" style={{padding:"40px 32px",maxWidth:420,width:"100%",textAlign:"center"}}>
        <div className="anim-bounce" style={{width:64,height:64,borderRadius:"50%",background:"var(--c-green-soft)",border:"2px solid rgba(21,128,61,0.2)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 20px"}}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--c-green)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 style={{fontSize:"1.4rem",marginBottom:8}}>Application Submitted!</h2>
        <p style={{color:"var(--c-text2)",fontSize:".8125rem",lineHeight:1.8,marginBottom:22}}>
          Your seller application has been received. Our admin team will review your details and notify you by email within 24–48 hours.
        </p>
        <div style={{background:"var(--c-bg2)",borderRadius:"var(--r)",padding:"14px 16px",marginBottom:22,textAlign:"left"}}>
          {[["Store name",form.store_name],["Phone",form.phone]].map(([k,v])=>(
            <div key={k} style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
              <span style={{fontSize:".78rem",color:"var(--c-text3)"}}>{k}</span>
              <span style={{fontSize:".78rem",color:"var(--c-text)",fontWeight:500}}>{v}</span>
            </div>
          ))}
        </div>
        <button className="btn btn-primary" onClick={()=>navigate("/")} style={{width:"100%",padding:"11px",marginBottom:8}}>Return Home</button>
        <button className="btn btn-ghost" onClick={()=>authService.getSellerReq().catch(()=>{})} style={{width:"100%",padding:"10px"}}>Check Status</button>
      </div>
    </div>
  );

  return(
    <div style={{minHeight:"100vh",background:"var(--c-bg)",display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{width:"100%",maxWidth:500,padding:"32px 0"}}>
        <Link to="/" style={{display:"inline-flex",alignItems:"center",gap:9,marginBottom:28,textDecoration:"none"}}>
          <div style={{width:32,height:32,background:"var(--c-accent)",borderRadius:7,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <span style={{color:"white",fontFamily:"var(--f-serif)",fontSize:14}}>L</span>
          </div>
          <span style={{fontFamily:"var(--f-serif)",fontSize:"1rem",color:"var(--c-text)"}}>Luxe Market</span>
        </Link>

        <div className="anim-fade-up" style={{marginBottom:22}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
            <div style={{width:38,height:38,borderRadius:8,background:"var(--c-amber-bg)",display:"flex",alignItems:"center",justifyContent:"center"}}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--c-amber)" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            </div>
            <h1 style={{fontSize:"1.5rem"}}>Become a Seller</h1>
          </div>
          <p style={{fontSize:".8rem",color:"var(--c-text2)"}}>Fill in your details and our team will review your application.</p>
        </div>

        <div className="anim-fade-up d1" style={{background:"var(--c-amber-bg)",border:"1px solid rgba(146,64,14,0.15)",borderRadius:"var(--r-lg)",padding:"12px 16px",marginBottom:18,display:"flex",gap:10,alignItems:"flex-start"}}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--c-amber)" strokeWidth="1.5" style={{flexShrink:0,marginTop:1}}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <p style={{fontSize:".78rem",color:"var(--c-amber)",lineHeight:1.7}}>Admin approval required. You'll receive an email once your application is reviewed.</p>
        </div>

        <div className="card anim-fade-up d2" style={{padding:"26px 24px"}}>
          {apiErr&&<div style={{background:"var(--c-red-bg)",border:"1px solid rgba(185,28,28,0.15)",borderRadius:"var(--r)",padding:"10px 12px",marginBottom:16,fontSize:".8rem",color:"var(--c-red)"}}>{apiErr}</div>}
          <form onSubmit={submit} style={{display:"flex",flexDirection:"column",gap:16}}>
            {[{l:"Store Name",k:"store_name",ph:"e.g. Ahmed's Luxury Boutique",t:"text"},].map(f=>(
              <div key={f.k}>
                <label style={{display:"block",fontSize:".7rem",color:"var(--c-text2)",fontWeight:500,marginBottom:5,textTransform:"uppercase",letterSpacing:".06em"}}>{f.l} *</label>
                <input className={`input ${errors[f.k]?"error":""}`} name={f.k} type={f.t} value={form[f.k]} onChange={ch} placeholder={f.ph}/>
                {errors[f.k]&&<p style={{marginTop:4,fontSize:".7rem",color:"var(--c-red)"}}>{errors[f.k]}</p>}
              </div>
            ))}
            <div>
              <label style={{display:"block",fontSize:".7rem",color:"var(--c-text2)",fontWeight:500,marginBottom:5,textTransform:"uppercase",letterSpacing:".06em"}}>Description *</label>
              <textarea className={`input ${errors.description?"error":""}`} name="description" value={form.description} onChange={ch}
                placeholder="Describe what you sell, your store concept…" rows={4} style={{resize:"vertical"}}/>
              <div style={{display:"flex",justifyContent:"space-between",marginTop:3}}>
                {errors.description?<p style={{fontSize:".7rem",color:"var(--c-red)"}}>{errors.description}</p>:<span/>}
                <span style={{fontSize:".65rem",color:form.description.length>=20?"var(--c-green)":"var(--c-text3)"}}>{form.description.length}/20 min</span>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {[{l:"National ID",k:"national_id",ph:"14-digit number"},{l:"Phone Number",k:"phone",ph:"01XXXXXXXXX"}].map(f=>(
                <div key={f.k}>
                  <label style={{display:"block",fontSize:".7rem",color:"var(--c-text2)",fontWeight:500,marginBottom:5,textTransform:"uppercase",letterSpacing:".06em"}}>{f.l} *</label>
                  <input className={`input ${errors[f.k]?"error":""}`} name={f.k} value={form[f.k]} onChange={ch} placeholder={f.ph}
                    style={{fontFamily:"var(--f-mono)"}}/>
                  {errors[f.k]&&<p style={{marginTop:4,fontSize:".65rem",color:"var(--c-red)"}}>{errors[f.k]}</p>}
                </div>
              ))}
            </div>
            <div style={{background:"var(--c-bg2)",borderRadius:"var(--r)",padding:"12px 14px"}}>
              <div style={{fontSize:".65rem",color:"var(--c-text3)",textTransform:"uppercase",letterSpacing:".07em",marginBottom:8}}>Requirements</div>
              {["Valid Egyptian National ID","Active phone number","Commitment to quality standards","Admin approval before selling"].map((r,i)=>(
                <div key={i} style={{display:"flex",alignItems:"center",gap:7,marginBottom:i<3?5:0}}>
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--c-green)" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  <span style={{fontSize:".78rem",color:"var(--c-text2)"}}>{r}</span>
                </div>
              ))}
            </div>
            <button type="submit" className={`btn btn-primary ${loading?"btn-loading":""}`} style={{padding:"12px",marginTop:4}}>
              {loading?<><div className="spinner spinner-white spinner-sm"/>&nbsp;Submitting…</>:<>Submit Application →</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
