import React from 'react';
import {Link} from 'react-router-dom';
import {usePocketBase} from './PocketBaseContext';
import {can,routeAccess} from './domain/access.mjs';
export {mayRead,mayWrite,optionalList} from './domain/access.mjs';
export function Access({module,action='read',children,fallback=null}){
  const pb=usePocketBase();return can(pb.authStore?.model,module,action)?<>{children}</>:fallback;
}
export function AccessLink({to,children,...props}){
  const pb=usePocketBase(),route=routeAccess(to.split('?')[0]);
  return route.module==='profile' || can(pb.authStore?.model,route.module,route.action)?<Link to={to} {...props}>{children}</Link>:<span className={props.className}>{children}</span>;
}
