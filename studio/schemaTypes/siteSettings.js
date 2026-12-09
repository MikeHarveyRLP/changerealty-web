import {defineType,defineField} from 'sanity';
export default defineType({name:'siteSettings',title:'Header & footer',type:'document',fields:[
 ...[['name','Your name','MIKE HARVEY'],['role','Professional title','BROKER / REALTOR®'],['phone','Call/text number','5195888088'],['brokerage','Brokerage name','Royal LePage Wolle Realty'],['address','Brokerage address','7-180 Northfield Dr W, Waterloo, ON N2L 0C7']].map(([name,title,initialValue])=>defineField({name,title,type:'string',initialValue,validation:r=>r.required().max(500)})),
 ...[['nameSize','Name size',16,36],['navSize','Navigation size',11,18],['footerSize','Brokerage text size',10,18]].map(([name,title,min,max])=>defineField({name,title,type:'number',description:'Optional size in pixels.',validation:r=>r.integer().min(min).max(max)}))
],preview:{prepare:()=>({title:'Header & footer',subtitle:'Shared across every website page'})}});
