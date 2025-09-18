import { api } from "../api";
function LogoutButton(){
  return <button className="btn outline" onClick={async ()=>{
    await api("/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }}>Log out</button>;
}
export default LogoutButton;