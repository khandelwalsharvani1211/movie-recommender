cmake_minimum_required(VERSION 3.14)
project(MovieRecommender CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Release build with optimisations
set(CMAKE_CXX_FLAGS_RELEASE "-O2")
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

add_executable(movie_recommender
    main.cpp
    Movie.cpp
    Database.cpp
    Recommendation.cpp
)

target_include_directories(movie_recommender PRIVATE ${CMAKE_CURRENT_SOURCE_DIR})
