package tn.esprit.mucroservice.msenrollment.feign;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.esprit.mucroservice.msenrollment.DTO.CourseDTO;

@FeignClient(name = "MS-COURSE")
public interface CourseFeignClient {

    @GetMapping("/api/courses/{id}")
    CourseDTO getCourseById(@PathVariable("id") Long id);
}
