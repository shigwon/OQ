package com.ssafy.oq.category.repository;

import com.ssafy.oq.category.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Integer> {

}
