package com.ssafy.oq.category.service;

import com.ssafy.oq.category.entity.Category;
import java.util.List;

public interface CategoryService {

    /***
     * 모든 카테고리 정보를 가져오는 함수
     * @return 전체 category list
     */
    public List<Category> getAllCategories();

    /**
     * 하나의 카테고리 정보 가져오는 함수
     */
    public Category getCategory(int categoryId);

}
