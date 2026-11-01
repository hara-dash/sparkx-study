import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
const ConfirmContext = createContext<(message: string) => Promise<boolean>>(async () => false);
export const useConfirmAction = () => useContext(ConfirmContext);
export function ConfirmProvider({children}: {children:ReactNode}) {
  const [message,setMessage] = useState<string|null>(null);
  const resolve = useRef<((value:boolean)=>void)|null>(null);
  function finish(value:boolean) { resolve.current?.(value); resolve.current=null; setMessage(null); }
  return <ConfirmContext.Provider value={text => new Promise<boolean>(res => {resolve.current?.(false);resolve.current=res;setMessage(text);})}>{children}<AlertDialog open={message!==null} onOpenChange={open => {if(!open) finish(false);}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirm action</AlertDialogTitle><AlertDialogDescription>{message}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel onClick={()=>finish(false)}>Cancel</AlertDialogCancel><AlertDialogAction onClick={()=>finish(true)}>Confirm</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></ConfirmContext.Provider>;
}