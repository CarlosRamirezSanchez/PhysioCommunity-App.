export const bodyData=(c:any)=>[c.age&&c.age+' años',c.height_cm&&c.height_cm+' cm',c.weight_kg&&c.weight_kg+' kg'].filter(Boolean).join(' · ');
