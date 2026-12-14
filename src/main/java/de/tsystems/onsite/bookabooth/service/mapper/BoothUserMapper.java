package de.tsystems.onsite.bookabooth.service.mapper;

import de.tsystems.onsite.bookabooth.domain.BoothUser;
import de.tsystems.onsite.bookabooth.domain.Company;
import de.tsystems.onsite.bookabooth.domain.PrivacyPolicy;
import de.tsystems.onsite.bookabooth.domain.User;
import de.tsystems.onsite.bookabooth.service.dto.BoothUserDTO;
import de.tsystems.onsite.bookabooth.service.dto.CompanyDTO;
import de.tsystems.onsite.bookabooth.service.dto.PrivacyPolicyDTO;
import de.tsystems.onsite.bookabooth.service.dto.UserDTO;
import org.mapstruct.*;

/**
 * Mapper for the entity {@link BoothUser} and its DTO {@link BoothUserDTO}.
 */
@Mapper(componentModel = "spring")
public interface BoothUserMapper extends EntityMapper<BoothUserDTO, BoothUser> {
    @Mapping(target = "user", source = "user", qualifiedByName = "userId")
    @Mapping(target = "company", source = "company", qualifiedByName = "companyId")
    @Mapping(target = "acceptedPrivacyPolicy", source = "acceptedPrivacyPolicy", qualifiedByName = "acceptedPrivacyPolicyId")
    BoothUserDTO toDto(BoothUser s);

    @Named("userId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "login", source = "login")
    @Mapping(target = "email", source = "email")
    UserDTO toDtoUserId(User user);

    @Named("companyId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "name", source = "name")
    CompanyDTO toDtoCompanyId(Company company);

    @Named("acceptedPrivacyPolicyId")
    @BeanMapping(ignoreByDefault = true)
    @Mapping(target = "id", source = "id")
    @Mapping(target = "fromDate", source = "fromDate")
    PrivacyPolicyDTO toDtoPrivacyPolicyId(PrivacyPolicy privacyPolicy);
}
