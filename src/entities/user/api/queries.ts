import { defineQuery } from "groq";

export const agentByEmailQuery =
  defineQuery(`*[_type == "agentUser" && (email == $email || (!defined(email) && identityLookup == $identityLookup))][0]{
            _id, _rev, _type, encryptedPayload, isApproved, agency, crmSync,
            email, companyName, legalCompanyName, phone, edrpou, city, site, taxForm
        }`);

export const agencyByLoginQuery =
  defineQuery(`*[_type == "agencyUser" && identityLookup == $identityLookup][0]{
            _id, _rev, _type, encryptedPayload
        }`);

export const agentByIdQuery = defineQuery(`*[_type == "agentUser" && _id == $id][0]{
            _id, _rev, _type, encryptedPayload, isApproved, agency, crmSync,
            email, companyName, legalCompanyName, phone, edrpou, city, site, taxForm
        }`);

export const agencyByIdQuery = defineQuery(`*[_type == "agencyUser" && _id == $id][0]{
            _id, _rev, _type, encryptedPayload
        }`);

export const userIdentityExistsQuery = defineQuery(`*[
                _type == $type &&
                (identityLookup == $identityLookup && ($type != "agentUser" || !defined(email)) ||
                  $type == "agentUser" && email == $identity) &&
                (!defined($excludingId) || _id != $excludingId)
            ][0]._id`);

export const agentsByAgencyQuery = defineQuery(`*[_type == "agentUser" && references($agencyId)]{
            _id, _rev, _type, encryptedPayload, isApproved, agency, crmSync,
            email, companyName, legalCompanyName, phone, edrpou, city, site, taxForm
        }`);
