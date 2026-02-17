import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FrontLayoutComponent } from './front-layout/front-layout.component';
import { HomeComponent } from './home/home.component';
import { AboutComponent } from './about/about.component';
import { EvaluationConfigComponent } from './evaluation/evaluation-config/evaluation-config.component';
import { ExamCreateComponent } from './evaluation/exam-create/exam-create.component';
import { QuizCreateComponent } from './evaluation/quiz-create/quiz-create.component';
import { EvaluationDashboardComponent } from './evaluation/evaluation-dashboard/evaluation-dashboard.component';
import { ExamTakingComponent } from './evaluation/exam-taking/exam-taking.component';

import { TrainerCourseCreateComponent } from './course/trainer-course-create/trainer-course-create.component';
import { TrainerCourseListComponent } from './course/trainer-course-list/trainer-course-list.component';
import { LearnerCourseDetailComponent } from './learner/learner-course-detail/learner-course-detail.component';
import { LearnerCourseListComponent } from './learner/learner-course-list/learner-course-list.component';
import { LearnerEnrollmentComponent } from './learner/learner-enrollment/learner-enrollment.component';
import { FormationComponent } from './learner/formation/formation.component';
import { QuizTakingComponent } from './evaluation/quiz-taking/quiz-taking.component';

const routes: Routes = [
  {
    path: '',
    component: FrontLayoutComponent,
    children: [
      { path: '', component: HomeComponent },
      { path: 'about', component: AboutComponent },
      { path: 'evaluation', component: EvaluationConfigComponent },
      { path: 'evaluation/edit/:id', component: EvaluationConfigComponent },
      { path: 'exam/create', component: ExamCreateComponent },
      { path: 'exam/edit/:id', component: ExamCreateComponent },
      { path: 'quiz/create', component: QuizCreateComponent },
      { path: 'quiz/edit/:id', component: QuizCreateComponent },
      { path: 'dashboard', component: EvaluationDashboardComponent },
      { path: 'examPlayer/:id', component: ExamTakingComponent },
      { path: 'quizPlayer/:id', component: QuizTakingComponent },

      {
        path: 'trainer_course/create',
        component: TrainerCourseCreateComponent,
      },
      { path: 'trainer_course/list', component: TrainerCourseListComponent },
      {
        path: 'learner_course/detail/:id',
        component: LearnerCourseDetailComponent,
      },
      { path: 'learner_course/list', component: LearnerCourseListComponent },
      {
        path: 'learner_enrollment/list/:courseId',
        component: LearnerEnrollmentComponent,
      },
      {
        path: 'learner/enrollment/success',
        component: LearnerEnrollmentComponent,
      },
      {
        path: 'learner/formation/:userId/:courseId',
        component: FormationComponent,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FrontOfficeRoutingModule {}
