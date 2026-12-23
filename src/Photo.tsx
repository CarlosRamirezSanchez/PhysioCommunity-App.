import {useSigned} from './useSigned';
export function Photo({url,alt}:{url:string,alt:string}){const src=useSigned(url);return src?<img src={src} alt={alt} loading="lazy"/>:null}
export function Video({url}:{url:string}){const src=useSigned(url);return src?<video controls preload="metadata" playsInline src={src}/>:null}
