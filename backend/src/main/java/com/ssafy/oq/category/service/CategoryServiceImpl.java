package com.ssafy.oq.category.service;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.category.repository.CategoryRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService{

    private final CategoryRepository categoryRepository;

    @Override
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    @Override
    public Category getCategory(int categoryId) {
        return categoryRepository.getReferenceById(categoryId);
    }

}
